# Catalan editorial and release review — 17 December 2026

## Scope reviewed

- 43 Catalan route records, including the three retirement and pension pages added on 17 December.
- Catalan page title, SEO title, description, lead, internal routes, official-source links, and shared page template integration.
- Catalan language switcher/navigation, route map, form locale handling, Worker routing, localized email templates, and sitemap release gate through the existing automated audits.

## Editorial corrections applied

- Removed Markdown emphasis markers from the Catalan home-page lead. The shared template renders this field as plain text, so the markers would otherwise have appeared literally.
- Replaced user-facing uses of “quitança” with “liquidació” / “liquidació final” for clearer and more consistent Catalan terminology.
- Improved the three new retirement and pension page titles and metadata to use more natural Catalan service language.
- Added regression checks for Markdown syntax in leads and the term “quitança”.

## Coverage and technical status

- 43/43 Catalan routes present in the route manifest and matching `catalanPathMap`.
- 4 routes intentionally remain `noindex`: `/ca/avis-legal`, `/ca/privacitat`, `/ca/cookies`, and `/ca/consulta-rebuda`.
- The other 39 Catalan pages are eligible for indexing only when `PUBLIC_CATALAN_RELEASE_ENABLED=true` and the existing release gate has been satisfied.
- Catalan form locale, Turnstile locale, Worker routing, localized emails, navigation, and internal routes remain covered by `scripts/audit-catalan.mjs` and the broader audit suite.
- `docs/release-approval.json` has not been changed. No approval flags, evidence, reviewer role, or review date have been fabricated.
- No production deploy, D1 migration, DNS change, email routing change, or privacy/legal-page edit was performed.

## Important distinction about review

This is an AI-assisted linguistic, editorial, and technical review. It is not a certification by a sworn translator, accredited Catalan language professional, practising lawyer, or the firm's designated legal reviewer. The release manifest continues to require genuine professional Catalan translation and Catalan legal-content sign-off before the production SEO release gate can open.

The legal notice, privacy notice, cookies page, Catalan contact form's first-layer privacy information, and confirmation page were not edited in this review, in accordance with the project owner's instruction to leave the identity/legal/privacy work excluded.

## Publication decision

The Catalan site remains technically prepared but production indexing remains blocked. The existing production release preflight additionally requires factual review of operator/professional disclosures, privacy and processing, service scope, Spanish/English legal content, and end-to-end staging contact tests. These are separate release controls and must not be bypassed by setting the Catalan release flag or removing audit checks.
