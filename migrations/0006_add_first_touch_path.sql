-- Preserve first internal landing page separately from the page immediately before contact.
ALTER TABLE consultations ADD COLUMN first_touch_path TEXT NOT NULL DEFAULT '';
