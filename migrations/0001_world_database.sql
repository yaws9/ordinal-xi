-- Ordinal XI world football database (Cloudflare D1 / SQLite).
-- Every fixture returned by the provider's date and live feeds is kept: all
-- countries, all levels. Rows are only rewritten when their fingerprint changes.

CREATE TABLE leagues (
  id INTEGER PRIMARY KEY,           -- provider league id
  name TEXT NOT NULL,
  country TEXT,
  logo TEXT,
  flag TEXT,
  season INTEGER,                   -- latest season seen
  updated_at INTEGER NOT NULL
);

CREATE TABLE teams (
  id INTEGER PRIMARY KEY,           -- provider team id
  name TEXT NOT NULL,
  logo TEXT,
  country TEXT,                     -- country of a domestic league it played in
  updated_at INTEGER NOT NULL
);

CREATE TABLE fixtures (
  id INTEGER PRIMARY KEY,           -- provider fixture id
  kickoff INTEGER NOT NULL,         -- epoch ms, UTC
  day TEXT NOT NULL,                -- UTC date of kickoff, YYYY-MM-DD
  status TEXT NOT NULL,
  elapsed INTEGER,
  league_id INTEGER NOT NULL,
  season INTEGER,
  round TEXT,
  home_id INTEGER NOT NULL,
  away_id INTEGER NOT NULL,
  home_goals INTEGER,
  away_goals INTEGER,
  ht_home INTEGER, ht_away INTEGER,
  et_home INTEGER, et_away INTEGER,
  pen_home INTEGER, pen_away INTEGER,
  venue TEXT,
  city TEXT,
  referee TEXT,
  fp TEXT NOT NULL,                 -- change fingerprint
  updated_at INTEGER NOT NULL
);
CREATE INDEX fixtures_day ON fixtures(day, league_id);
CREATE INDEX fixtures_league ON fixtures(league_id, season, kickoff);
CREATE INDEX fixtures_home ON fixtures(home_id, kickoff);
CREATE INDEX fixtures_away ON fixtures(away_id, kickoff);

CREATE TABLE coaches (
  id INTEGER PRIMARY KEY,           -- provider coach id
  name TEXT NOT NULL,
  firstname TEXT,
  lastname TEXT,
  nationality TEXT,
  birth_date TEXT,
  photo TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE coach_career (
  coach_id INTEGER NOT NULL,
  team_id INTEGER NOT NULL,
  team_name TEXT,
  start TEXT NOT NULL DEFAULT '',
  "end" TEXT,
  PRIMARY KEY (coach_id, team_id, start)
);
CREATE INDEX coach_career_team ON coach_career(team_id, start);

CREATE TABLE coach_sync (
  team_id INTEGER PRIMARY KEY,
  checked_at INTEGER NOT NULL,
  coach_id INTEGER                  -- current coach, if the provider names one
);

-- One row per date fetched from the provider (live window, revisits, history).
CREATE TABLE sync_days (
  day TEXT PRIMARY KEY,
  fetched_at INTEGER NOT NULL,
  fixtures INTEGER NOT NULL,
  source TEXT NOT NULL
);

-- Accent-insensitive name search. rowid = id*2 (teams) or id*2+1 (leagues).
CREATE VIRTUAL TABLE search USING fts5(name, kind UNINDEXED, ref UNINDEXED, country UNINDEXED,
  tokenize = 'unicode61 remove_diacritics 2');
CREATE TRIGGER teams_ai AFTER INSERT ON teams BEGIN
  INSERT INTO search(rowid, name, kind, ref, country) VALUES (new.id*2, new.name, 'team', new.id, new.country);
END;
CREATE TRIGGER teams_au AFTER UPDATE OF name, country ON teams BEGIN
  DELETE FROM search WHERE rowid = old.id*2;
  INSERT INTO search(rowid, name, kind, ref, country) VALUES (new.id*2, new.name, 'team', new.id, new.country);
END;
CREATE TRIGGER leagues_ai AFTER INSERT ON leagues BEGIN
  INSERT INTO search(rowid, name, kind, ref, country) VALUES (new.id*2+1, new.name, 'league', new.id, new.country);
END;
CREATE TRIGGER leagues_au AFTER UPDATE OF name, country ON leagues BEGIN
  DELETE FROM search WHERE rowid = old.id*2+1;
  INSERT INTO search(rowid, name, kind, ref, country) VALUES (new.id*2+1, new.name, 'league', new.id, new.country);
END;
