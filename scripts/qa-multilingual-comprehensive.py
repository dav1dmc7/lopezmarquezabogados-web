#!/usr/bin/env python3
"""Interactive QA for the ES/EN/CA site using a local Astro preview.

Read-only for contact/lead systems: it submits only the local severance
calculator with synthetic values. It never submits contact forms, sends email,
opens WhatsApp, or writes to D1/Cloudflare.
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("SITE_BASE_URL", "http://127.0.0.1:4321").rstrip("/")
OUT = Path(".audit360-playwright-comprehensive")
SHOTS = OUT / "screenshots"

ROUTES = {
    "es": {
        "home": "/",
        "employment": "/laboral",
        "dismissal": "/laboral/despidos",
        "calculator": "/laboral/indemnizacion-despido",
        "contact": "/contacto",
        "switch": {"es": "/", "en": "/en", "ca": "/ca"},
        "calc_switch": {
            "es": "/laboral/indemnizacion-despido",
            "en": "/en/employment-severance",
            "ca": "/ca/dret-laboral/indemnitzacio-acomiadament",
        },
    },
    "en": {
        "home": "/en",
        "employment": "/en/employment",
        "dismissal": "/en/employment-dismissal",
        "calculator": "/en/employment-severance",
        "contact": "/en/contact",
        "switch": {"es": "/", "en": "/en", "ca": "/ca"},
        "calc_switch": {
            "es": "/laboral/indemnizacion-despido",
            "en": "/en/employment-severance",
            "ca": "/ca/dret-laboral/indemnitzacio-acomiadament",
        },
    },
    "ca": {
        "home": "/ca",
        "employment": "/ca/dret-laboral",
        "dismissal": "/ca/dret-laboral/acomiadaments",
        "calculator": "/ca/dret-laboral/indemnitzacio-acomiadament",
        "contact": "/ca/contacte",
        "switch": {"es": "/", "en": "/en", "ca": "/ca"},
        "calc_switch": {
            "es": "/laboral/indemnizacion-despido",
            "en": "/en/employment-severance",
            "ca": "/ca/dret-laboral/indemnitzacio-acomiadament",
        },
    },
}

HOME_CALC = {
    "es": "/laboral/indemnizacion-despido",
    "en": "/en/employment-severance",
    "ca": "/ca/dret-laboral/indemnitzacio-acomiadament",
}


def path_of(url: str) -> str:
    path = urlsplit(url).path or "/"
    return path.rstrip("/") or "/"


def record_failure(report: dict, case: str, expected=None, actual=None, locale=None):
    item = {"case": case}
    if locale:
        item["locale"] = locale
    if expected is not None:
        item["expected"] = expected
    if actual is not None:
        item["actual"] = actual
    report["failures"].append(item)


def goto(page, path: str):
    page.goto(urljoin(BASE_URL + "/", path.lstrip("/")), wait_until="domcontentloaded", timeout=25000)
    try:
        page.wait_for_load_state("networkidle", timeout=2500)
    except PlaywrightTimeoutError:
        pass
    page.wait_for_timeout(250)


def trigger_reveal_sections(page):
    """Scroll through the actual viewport so IntersectionObserver reveals sections."""
    metrics = page.evaluate("""() => ({height: document.documentElement.scrollHeight,
      viewport: window.innerHeight, count: document.querySelectorAll('[data-reveal]').length})""")
    step = max(280, int(metrics["viewport"] * 0.72))
    y = 0
    while y < metrics["height"]:
        page.evaluate("y => window.scrollTo(0, y)", y)
        page.wait_for_timeout(90)
        y += step
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(450)
    states = page.locator("[data-reveal]").evaluate_all("""els => els.map(el => {
      const s = getComputedStyle(el);
      return {tag: el.tagName.toLowerCase(), className: String(el.className || ''),
        opacity: Number(s.opacity), visibility: s.visibility,
        rectHeight: Math.round(el.getBoundingClientRect().height)};
    })""")
    return {"data_reveal_count": len(states),
            "revealed_or_visible": sum(1 for x in states if x["visibility"] != "hidden" and x["opacity"] > 0.05),
            "states": states}


def first_visible_link(page, href: str):
    # Use a CSS locator directly; choose the first visible matching anchor.
    loc = page.locator(f'a[href="{href}"]')
    for i in range(loc.count()):
        candidate = loc.nth(i)
        try:
            if candidate.is_visible():
                return candidate
        except Exception:
            continue
    return None


def click_and_check(page, href: str, expected_path: str, report: dict, case: str, locale: str):
    link = first_visible_link(page, href)
    if link is None:
        record_failure(report, case, expected_path, "No visible anchor", locale)
        report["journeys"].append({"locale": locale, "case": case, "expected": expected_path, "actual": None, "passed": False})
        return False
    try:
        link.click(timeout=7000)
        page.wait_for_timeout(350)
        actual = path_of(page.url)
        passed = actual == expected_path
    except Exception as exc:
        actual = f"{type(exc).__name__}: {exc}"
        passed = False
    report["journeys"].append({"locale": locale, "case": case, "expected": expected_path, "actual": actual, "passed": passed})
    if not passed:
        record_failure(report, case, expected_path, actual, locale)
    return passed


def audit_links(page, context, locale: str, report: dict, kind: str):
    links = page.locator("a[href]").evaluate_all("""els => els.map(a => ({
      text: (a.innerText || a.getAttribute('aria-label') || '').trim().replace(/\\s+/g,' ').slice(0,180),
      href: a.getAttribute('href'), className: String(a.className || ''),
      target: a.getAttribute('target') || ''
    }))""")
    checked = []
    for item in links:
        href = item.get("href") or ""
        if not href or href.startswith(("mailto:", "tel:", "wa.me:", "javascript:")):
            continue
        resolved = urljoin(page.url, href)
        parsed = urlsplit(resolved)
        base = urlsplit(BASE_URL)
        if parsed.scheme not in ("http", "https") or parsed.netloc != base.netloc:
            continue
        if href.startswith("#") or (parsed.path == urlsplit(page.url).path and parsed.fragment):
            target_exists = page.evaluate("id => Boolean(document.getElementById(id))", parsed.fragment)
            row = {**item, "resolved": resolved, "kind": "fragment", "target_exists": target_exists}
            checked.append(row)
            if not target_exists:
                record_failure(report, f"{kind} fragment target", href, "missing target id", locale)
            continue
        # Language switcher links are intentionally cross-locale; other links should stay in locale.
        target_path = path_of(resolved)
        allowed_switch = "language-switch" in item.get("className", "")
        expected_prefix = "/en" if locale == "en" else "/ca" if locale == "ca" else None
        unexpected_locale = bool(expected_prefix and target_path.startswith(("/en", "/ca")) and not target_path.startswith(expected_prefix) and not allowed_switch)
        if locale == "es" and (target_path.startswith("/en") or target_path.startswith("/ca")) and not allowed_switch:
            unexpected_locale = True
        if unexpected_locale:
            record_failure(report, f"{kind} internal locale link", "same locale or language-switcher", item, locale)
        try:
            response = context.request.get(resolved, timeout=10000)
            status = response.status
            ok = status < 400
        except Exception as exc:
            status, ok = None, False
            row_error = f"{type(exc).__name__}: {exc}"
        else:
            row_error = None
        row = {**item, "resolved": resolved, "status": status, "ok": ok}
        if row_error:
            row["error"] = row_error
        checked.append(row)
        if not ok:
            record_failure(report, f"{kind} internal route", "HTTP 2xx/3xx", row, locale)
    return {"anchors": len(links), "internal_routes_checked": len(checked), "checks": checked}


def browser_today(page) -> str:
    return page.evaluate("""() => { const d = new Date(); const p = n => String(n).padStart(2,'0');
      return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; }""")


def add_days(iso: str, amount: int) -> str:
    d = date.fromisoformat(iso) + timedelta(days=amount)
    return d.isoformat()


def run_calculator_dates(page, locale: str, report: dict):
    start = page.locator("#calc-inicio")
    end = page.locator("#calc-fin")
    salary = page.locator("#calc-salario")
    submit = page.locator("#indemnizacion-calculadora button[type='submit']")
    error = page.locator("#calculadora-error")
    result = page.locator("#calculadora-resultado")
    tests = {}
    initial_text = result.text_content() or ""
    tests["initial_state"] = {
        "result_hidden": not result.is_visible(),
        "contains_zero_currency": "0,00 €" in initial_text or "€0.00" in initial_text,
        "contains_catalan_castilian_hybrid": "Despido declarat improcedent" in initial_text,
        "placeholder_excerpt": initial_text[:500],
    }
    if not tests["initial_state"]["result_hidden"] or tests["initial_state"]["contains_zero_currency"] or tests["initial_state"]["contains_catalan_castilian_hybrid"]:
        record_failure(report, "calculator initial state", "hidden result with neutral placeholders and correct Catalan", tests["initial_state"], locale)
    today = browser_today(page)
    tests["today"] = today
    tests["start_max"] = start.get_attribute("max")
    if tests["start_max"] != today:
        record_failure(report, "dynamic start-date max", today, tests["start_max"], locale)

    old_start = add_days(today, -365)
    end.fill(add_days(today, 60))
    start.fill(old_start)
    page.wait_for_timeout(150)
    tests["end_min_after_start"] = end.get_attribute("min")
    if tests["end_min_after_start"] != old_start:
        record_failure(report, "termination min follows start", old_start, tests["end_min_after_start"], locale)

    # Synthetic local-only inputs; no contact form is ever submitted.
    salary.fill("30000")
    page.locator("#calc-periodo").select_option("annual")

    future_start = add_days(today, 1)
    start.fill(future_start)
    end.fill(add_days(today, 90))
    submit.click()
    page.wait_for_timeout(120)
    tests["future_start"] = {"result_visible": result.is_visible(), "error_visible": error.is_visible(), "error_text": error.inner_text() if error.is_visible() else ""}
    if tests["future_start"]["result_visible"] or not tests["future_start"]["error_visible"]:
        record_failure(report, "future employment start rejected", "error visible; no result", tests["future_start"], locale)

    start.fill(old_start)
    planned_end = add_days(today, 90)
    end.fill(planned_end)
    submit.click()
    page.wait_for_timeout(180)
    text = result.inner_text() if result.is_visible() else ""
    planned_markers = ["simulación de extinción prevista", "planned-termination simulation", "simulació d’extinció prevista", "simulacio d'extincio prevista"]
    notice_found = any(m in text.lower() for m in planned_markers)
    tests["planned_termination"] = {"result_visible": result.is_visible(), "notice_found": notice_found, "result_excerpt": text[:900]}
    if not result.is_visible() or not notice_found:
        record_failure(report, "planned termination disclosure", "result visible with localized notice", tests["planned_termination"], locale)

    start.fill(old_start)
    end.fill(add_days(today, -400))
    submit.click()
    page.wait_for_timeout(120)
    tests["termination_before_start"] = {"result_visible": result.is_visible(), "error_visible": error.is_visible(), "error_text": error.inner_text() if error.is_visible() else ""}
    if tests["termination_before_start"]["result_visible"] or not tests["termination_before_start"]["error_visible"]:
        record_failure(report, "termination before start rejected", "error visible; no result", tests["termination_before_start"], locale)

    same_day = add_days(today, -30)
    start.fill(same_day)
    end.fill(same_day)
    submit.click()
    page.wait_for_timeout(120)
    tests["same_day_accepted"] = result.is_visible() and not error.is_visible()
    if not tests["same_day_accepted"]:
        record_failure(report, "same-day employment and termination", "valid estimate", tests["same_day_accepted"], locale)

    start.fill("2024-12-31")
    end.fill("2025-01-01")
    submit.click()
    page.wait_for_timeout(120)
    tests["year_boundary_accepted"] = result.is_visible() and not error.is_visible()
    if not tests["year_boundary_accepted"]:
        record_failure(report, "year boundary date", "valid estimate", tests["year_boundary_accepted"], locale)

    start.fill("2024-02-29")
    end.fill("2024-03-01")
    submit.click()
    page.wait_for_timeout(120)
    tests["leap_day_accepted"] = result.is_visible() and not error.is_visible()
    if not tests["leap_day_accepted"]:
        record_failure(report, "leap day", "valid estimate", tests["leap_day_accepted"], locale)

    # Native date controls reject an impossible ISO date. Set it through DOM as a second guard.
    page.evaluate("""() => { const el=document.querySelector('#calc-inicio');
      el.value='2025-02-29'; el.dispatchEvent(new Event('input',{bubbles:true}));
      el.dispatchEvent(new Event('change',{bubbles:true})); }""")
    submit.click()
    page.wait_for_timeout(120)
    tests["impossible_manual_date"] = {"start_value": start.input_value(), "error_visible": error.is_visible(), "result_visible": result.is_visible()}
    if tests["impossible_manual_date"]["start_value"] or not tests["impossible_manual_date"]["error_visible"] or tests["impossible_manual_date"]["result_visible"]:
        record_failure(report, "impossible manual date", "invalid date rejected", tests["impossible_manual_date"], locale)

    return tests


def take_page_screenshots(page, locale: str, kind: str, report: dict, viewport: str):
    stem = f"{locale}-{kind}-{viewport}"
    # Preserve the consent notice as a separate reviewable state.
    banner = page.locator("#lm-consent-banner")
    if banner.count() and banner.is_visible():
        page.screenshot(path=str(SHOTS / f"{stem}-consent.png"), full_page=False)
        reject = page.locator("#lm-consent-reject")
        if reject.count() and reject.is_visible():
            reject.click(timeout=3000)
            page.wait_for_timeout(180)
    page.screenshot(path=str(SHOTS / f"{stem}-top.png"), full_page=False)
    reveal = trigger_reveal_sections(page)
    page.screenshot(path=str(SHOTS / f"{stem}-full-revealed.png"), full_page=True)
    report["viewport_runs"].append({"locale": locale, "kind": kind, "viewport": viewport, "width": page.viewport_size["width"],
                                    "height": page.viewport_size["height"], "reveal": reveal})


def test_mobile_nav(page, locale: str, report: dict):
    page.goto(urljoin(BASE_URL + "/", ROUTES[locale]["home"].lstrip("/")), wait_until="domcontentloaded", timeout=25000)
    toggle = page.locator(".nav-toggle")
    if not toggle.count():
        record_failure(report, "mobile navigation toggle", "one .nav-toggle", "missing", locale)
        return
    try:
        if toggle.get_attribute("aria-expanded") != "true":
            toggle.click(timeout=5000)
        page.wait_for_timeout(120)
        expanded = toggle.get_attribute("aria-expanded")
        nav_visible = page.locator("#main-nav").is_visible()
        report["mobile_navigation"].append({"locale": locale, "expanded": expanded, "nav_visible": nav_visible})
        if expanded != "true" or not nav_visible:
            record_failure(report, "mobile navigation opens", "aria-expanded=true and nav visible", {"expanded": expanded, "visible": nav_visible}, locale)
        # Ensure the employment route remains reachable within the open mobile menu.
        expected = ROUTES[locale]["employment"]
        if first_visible_link(page, expected) is None:
            record_failure(report, "mobile employment link", expected, "not visible", locale)
        else:
            click_and_check(page, expected, expected, report, "mobile menu employment route", locale)
    except Exception as exc:
        record_failure(report, "mobile navigation interaction", "menu open and route reachable", f"{type(exc).__name__}: {exc}", locale)


def main():
    OUT.mkdir(exist_ok=True)
    SHOTS.mkdir(parents=True, exist_ok=True)
    report = {
        "base_url": BASE_URL,
        "tested_at": datetime.now().astimezone().isoformat(),
        "scope": "local preview only; no contact submissions, email, WhatsApp, D1 writes or Cloudflare changes",
        "pages": [], "journeys": [], "language_switches": [], "date_tests": {},
        "mobile_navigation": [], "viewport_runs": [], "homepage_structure": {}, "failures": [],
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        desktop = browser.new_context(viewport={"width": 1365, "height": 900}, device_scale_factor=1)
        page = desktop.new_page()

        for locale, routes in ROUTES.items():
            for kind in ("home", "employment", "dismissal", "calculator"):
                path = routes[kind]
                goto(page, path)
                status = page.locator("body").count() > 0
                page_title = page.title()
                inv = audit_links(page, desktop, locale, report, f"{kind} inventory")
                page_data = {"locale": locale, "kind": kind, "path": path, "title": page_title,
                             "body_loaded": status, "links": inv}
                report["pages"].append(page_data)
                if kind in ("home", "calculator"):
                    take_page_screenshots(page, locale, kind, report, "desktop")
                if kind == "calculator":
                    report["date_tests"][locale] = run_calculator_dates(page, locale, report)

            # Nine primary calculator journeys: home, dismissal detail and practice overview.
            for source_kind, case_name in (("home", "homepage direct calculator entry"),
                                           ("dismissal", "dismissal detail calculator entry"),
                                           ("employment", "employment overview calculator entry")):
                goto(page, routes[source_kind])
                click_and_check(page, routes["calculator"], routes["calculator"], report, case_name, locale)

            # Contact CTA: navigate to contact only. Never fill or submit the form.
            goto(page, routes["home"])
            click_and_check(page, routes["contact"], routes["contact"], report, "homepage contact CTA destination", locale)

            # Test all locale switches on home and calculator pages. Compare URL path, not absolute URL.
            for source_kind, expected_map in (("home", routes["switch"]), ("calculator", routes["calc_switch"])):
                for target_locale, expected_path in expected_map.items():
                    goto(page, routes[source_kind])
                    switch = page.locator(f'a.language-switch[href="{expected_path}"]')
                    if not switch.count():
                        record_failure(report, f"{source_kind} language switch to {target_locale}", expected_path, "missing switch link", locale)
                        report["language_switches"].append({"locale": locale, "source": source_kind, "target": target_locale, "expected": expected_path, "passed": False})
                        continue
                    switch.first.click(timeout=6000)
                    page.wait_for_timeout(250)
                    actual_path = path_of(page.url)
                    passed = actual_path == expected_path
                    report["language_switches"].append({"locale": locale, "source": source_kind, "target": target_locale,
                                                         "expected": expected_path, "actual": actual_path, "passed": passed})
                    if not passed:
                        record_failure(report, f"{source_kind} language switch to {target_locale}", expected_path, actual_path, locale)

            # Return-to-service link on each calculator.
            goto(page, routes["calculator"])
            back_href = routes["employment"]
            back_link = first_visible_link(page, back_href)
            if back_link is None:
                record_failure(report, "calculator return-to-service link", back_href, "missing", locale)
            else:
                click_and_check(page, back_href, back_href, report, "calculator return-to-service link", locale)

            # Homepage structural parity and guarded Catalan release path.
            goto(page, routes["home"])
            structure = page.evaluate("""() => ({
              sections: document.querySelectorAll('main > section').length,
              dataReveal: document.querySelectorAll('main [data-reveal]').length,
              links: [...document.querySelectorAll('main a[href]')].map(a=>a.getAttribute('href')),
              headings: [...document.querySelectorAll('main h1, main h2, main h3')].map(h=>(h.innerText||'').trim()).filter(Boolean)
            })""")
            report["homepage_structure"][locale] = structure
            if locale == "ca":
                if routes["calculator"] not in structure["links"]:
                    record_failure(report, "Catalan homepage direct calculator entry", routes["calculator"], "missing", locale)
                if "/ca/dret-laboral/jubilacio-pensions" not in structure["links"]:
                    record_failure(report, "Catalan homepage retirement information link", "/ca/dret-laboral/jubilacio-pensions", "missing", locale)
                if any("/ca/dret-laboral/simulador-jubilacio" in (x or "") for x in structure["links"]):
                    record_failure(report, "Catalan homepage must not promote gated retirement simulator", "no simulator link", structure["links"], locale)

        # Catalan and Spanish homepages should share the same top-level section count.
        es_count = report["homepage_structure"].get("es", {}).get("sections")
        ca_count = report["homepage_structure"].get("ca", {}).get("sections")
        parity = {"es_sections": es_count, "ca_sections": ca_count, "matched": es_count == ca_count}
        report["homepage_structure"]["es_ca_parity"] = parity
        if es_count != ca_count:
            record_failure(report, "Spanish/Catalan homepage section parity", es_count, ca_count, "ca")

        # Mobile viewport: test menu, overflow and capture home + calculator for each locale.
        mobile = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
        mobile_page = mobile.new_page()
        for locale, routes in ROUTES.items():
            goto(mobile_page, routes["home"])
            overflow = mobile_page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
            report.setdefault("mobile_overflow", []).append({"locale": locale, "page": "home", "horizontal_overflow": overflow})
            if overflow:
                record_failure(report, "mobile homepage horizontal overflow", False, True, locale)
            take_page_screenshots(mobile_page, locale, "home", report, "mobile")
            test_mobile_nav(mobile_page, locale, report)

            goto(mobile_page, routes["calculator"])
            overflow = mobile_page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
            report["mobile_overflow"].append({"locale": locale, "page": "calculator", "horizontal_overflow": overflow})
            if overflow:
                record_failure(report, "mobile calculator horizontal overflow", False, True, locale)
            # Capture only the calculator component in the mobile viewport, avoiding fixed overlays.
            shell = mobile_page.locator(".calculator-shell")
            if shell.count() and shell.is_visible():
                shell.screenshot(path=str(SHOTS / f"{locale}-calculator-mobile-component.png"))
            else:
                record_failure(report, "mobile calculator shell visible", True, False, locale)

        mobile.close()
        desktop.close()
        browser.close()

    report["summary"] = {
        "pages_inspected": len(report["pages"]),
        "calculator_journeys": sum(1 for x in report["journeys"] if x["passed"] and "calculator entry" in x["case"]),
        "journeys_passed": sum(1 for x in report["journeys"] if x["passed"]),
        "language_switches_passed": sum(1 for x in report["language_switches"] if x["passed"]),
        "date_locale_suites": len(report["date_tests"]),
        "viewport_runs": len(report["viewport_runs"]),
        "failures": len(report["failures"]),
        "screenshots_directory": str(SHOTS),
    }
    path = OUT / "multilingual-comprehensive-qa.json"
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report["summary"], ensure_ascii=False, indent=2))
    print(f"Full report: {path}")
    print(f"Screenshots: {SHOTS}")
    if report["failures"]:
        print("FAILURES:")
        for failure in report["failures"]:
            print(json.dumps(failure, ensure_ascii=False))
        return 1
    print("PASS: no automated failures detected")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("Interrupted.", file=sys.stderr)
        raise SystemExit(130)
