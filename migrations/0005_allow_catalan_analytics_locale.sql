-- Allow Catalan analytics events. Preserve every existing event and recreate all indexes.
-- D1/SQLite cannot alter a CHECK constraint in place, so rebuild the table transactionally.
CREATE TABLE analytics_events_new (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  event_name TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('es', 'en', 'ca')),
  path TEXT NOT NULL,
  page_category TEXT NOT NULL,
  referrer_host TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL DEFAULT '',
  depth INTEGER,
  active_seconds INTEGER,
  tool_name TEXT NOT NULL DEFAULT '',
  contact_area TEXT NOT NULL DEFAULT ''
);

INSERT INTO analytics_events_new (
  id, created_at, visitor_id, session_id, event_name, locale, path, page_category,
  referrer_host, channel, depth, active_seconds, tool_name, contact_area
)
SELECT
  id, created_at, visitor_id, session_id, event_name, locale, path, page_category,
  referrer_host, channel, depth, active_seconds, tool_name, contact_area
FROM analytics_events;

DROP TABLE analytics_events;
ALTER TABLE analytics_events_new RENAME TO analytics_events;

CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_created ON analytics_events(event_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_path_created ON analytics_events(path, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_session_created ON analytics_events(session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_category_created ON analytics_events(page_category, created_at DESC);
