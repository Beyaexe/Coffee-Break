-- Anonymous browser progress and a private, temporary email delivery queue.
CREATE TABLE IF NOT EXISTS reward_progress (
  browser_hash TEXT PRIMARY KEY,
  found INTEGER NOT NULL CHECK (found BETWEEN 0 AND 7)
);

CREATE TABLE IF NOT EXISTS reward_claims (
  browser_hash TEXT PRIMARY KEY REFERENCES reward_progress(browser_hash),
  id TEXT NOT NULL UNIQUE,
  email TEXT,
  body TEXT,
  created_at TEXT NOT NULL,
  delivered_at TEXT,
  CHECK ((delivered_at IS NULL AND email IS NOT NULL AND body IS NOT NULL)
      OR (delivered_at IS NOT NULL AND email IS NULL AND body IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_reward_pending ON reward_claims(created_at, id) WHERE delivered_at IS NULL;

CREATE TABLE IF NOT EXISTS reward_daily (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK (count BETWEEN 0 AND 25)
);
CREATE TRIGGER IF NOT EXISTS limit_daily_rewards
BEFORE INSERT ON reward_claims
BEGIN
  INSERT INTO reward_daily(day, count) VALUES(substr(NEW.created_at, 1, 10), 1)
    ON CONFLICT(day) DO UPDATE SET count = count + 1;
END;
