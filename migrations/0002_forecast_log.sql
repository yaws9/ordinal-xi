-- Pre-match forecasts as published at kickoff. Rows are inserted once and never updated, so the
-- live model performance page can be checked against what was shown before each match.
CREATE TABLE forecast_log (
  fixture_id INTEGER PRIMARY KEY,   -- provider fixture id (results come from fixtures)
  model TEXT NOT NULL,              -- model that made the estimate
  expected_home REAL NOT NULL,      -- home expected score E
  p_home REAL NOT NULL,
  p_draw REAL NOT NULL,
  p_away REAL NOT NULL,
  home_key TEXT,                    -- archive club ids (web/matches file names)
  away_key TEXT,
  home_elo REAL,
  away_elo REAL,
  home_advantage REAL,
  rating_date TEXT,                 -- last match day in the ratings used
  captured_at TEXT NOT NULL,        -- when the estimate was fixed (kickoff)
  logged_at INTEGER NOT NULL        -- epoch ms of insertion
);
CREATE INDEX forecast_log_home ON forecast_log(home_key);
CREATE INDEX forecast_log_away ON forecast_log(away_key);
