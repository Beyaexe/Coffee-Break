CREATE INDEX IF NOT EXISTS idx_messages_parent ON messages(parent_id);
CREATE INDEX IF NOT EXISTS idx_messages_admin ON messages(status, created_at, id);
CREATE INDEX IF NOT EXISTS idx_messages_root_cursor ON messages(status, published_at DESC, id DESC) WHERE parent_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_messages_reply_cursor ON messages(root_id, status, published_at ASC, id ASC) WHERE parent_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS owner_messages (
  message_id TEXT PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS verified_tokens (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_verified_tokens_expiry ON verified_tokens(expires_at);

CREATE TABLE IF NOT EXISTS daily_submissions (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK (count BETWEEN 0 AND 1000)
);

CREATE TRIGGER IF NOT EXISTS limit_daily_submissions
BEFORE INSERT ON messages WHEN NEW.status = 'pending'
BEGIN
  INSERT INTO daily_submissions(day, count)
    VALUES(substr(NEW.created_at, 1, 10), 1)
    ON CONFLICT(day) DO UPDATE SET count = count + 1;
END;
