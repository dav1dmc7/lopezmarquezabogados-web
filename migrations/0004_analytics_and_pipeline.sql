-- First-party, consent-based analytics. This table intentionally contains no personal contact data, raw IPs, user agents, full referrers or query strings.
CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  event_name TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('es', 'en')),
  path TEXT NOT NULL,
  page_category TEXT NOT NULL,
  referrer_host TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL DEFAULT '',
  depth INTEGER,
  active_seconds INTEGER,
  tool_name TEXT NOT NULL DEFAULT '',
  contact_area TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_created ON analytics_events(event_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_path_created ON analytics_events(path, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_session_created ON analytics_events(session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_category_created ON analytics_events(page_category, created_at DESC);

CREATE TABLE IF NOT EXISTS consultation_pipeline (
  consultation_id TEXT PRIMARY KEY REFERENCES consultations(id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new','under_review','qualified','proposal_sent','client','not_accepted','referred','spam')),
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_consultation_pipeline_stage ON consultation_pipeline(stage, updated_at DESC);

CREATE TABLE IF NOT EXISTS consultation_stage_history (
  id TEXT PRIMARY KEY,
  consultation_id TEXT NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('new','under_review','qualified','proposal_sent','client','not_accepted','referred','spam')),
  changed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_consultation_stage_history_lead ON consultation_stage_history(consultation_id, changed_at DESC);

-- Existing enquiries enter the manual pipeline as new. Delivery status is not changed.
INSERT OR IGNORE INTO consultation_pipeline (consultation_id, stage, updated_at)
SELECT id, 'new', created_at FROM consultations;
INSERT INTO consultation_stage_history (id, consultation_id, stage, changed_at)
SELECT lower(hex(randomblob(16))), id, 'new', created_at FROM consultations
WHERE NOT EXISTS (
  SELECT 1 FROM consultation_stage_history h WHERE h.consultation_id = consultations.id
);
