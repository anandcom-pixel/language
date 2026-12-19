-- Cloudflare D1 Schema for FOLIO Multilingual Literary & Culture Hub
CREATE TABLE IF NOT EXISTS site_data (
  id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);
