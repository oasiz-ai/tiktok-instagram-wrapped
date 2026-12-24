CREATE TABLE IF NOT EXISTS control (
  id INTEGER PRIMARY KEY CHECK(id=1),
  phase TEXT NOT NULL CHECK(phase IN ('off','check','live','paused','closed')),
  started INTEGER NOT NULL,
  ends INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO control(id,phase,started,ends)
VALUES(1,'off',0,unixepoch('2027-01-01T08:00:00Z'));

-- The original control row and all A/B counts are retained for historical reporting.
CREATE TABLE IF NOT EXISTS experiments (
  phase TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK(status IN ('off','live','paused','closed')),
  started INTEGER NOT NULL,
  ends INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO experiments(phase,status,started,ends)
VALUES('ac','off',0,unixepoch('2027-01-01T08:00:00Z'));

CREATE TABLE IF NOT EXISTS counts (
  phase TEXT NOT NULL, slot INTEGER NOT NULL, arm TEXT NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0, card INTEGER NOT NULL DEFAULT 0,
  story_tap INTEGER NOT NULL DEFAULT 0, card_tap INTEGER NOT NULL DEFAULT 0,
  any_tap INTEGER NOT NULL DEFAULT 0, preview INTEGER NOT NULL DEFAULT 0,
  shared INTEGER NOT NULL DEFAULT 0, save INTEGER NOT NULL DEFAULT 0,
  copied INTEGER NOT NULL DEFAULT 0, action INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(phase,slot,arm)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS reviews (
  slot INTEGER PRIMARY KEY, phase TEXT NOT NULL, summary TEXT NOT NULL, decision TEXT NOT NULL
);
CREATE VIEW IF NOT EXISTS score AS
SELECT phase, arm, sum(seen) viewers, sum(card) cards, sum(any_tap) taps, sum(story_tap) story_taps,
       sum(card_tap) card_taps, sum(preview) previews, sum(action) actions, sum(shared) shares,
       sum(save) saves, sum(copied) copies, sum(failed) failures,
       round(100.0 * sum(any_tap)/nullif(sum(seen),0),2) tap_pct,
       round(100.0 * sum(card)/nullif(sum(seen),0),2) card_pct,
       round(100.0 * sum(action)/nullif(sum(seen),0),2) action_pct
FROM counts GROUP BY phase, arm;
