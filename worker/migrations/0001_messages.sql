CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  parent_id TEXT REFERENCES messages(id) ON DELETE CASCADE,
  root_id TEXT REFERENCES messages(id) ON DELETE CASCADE,
  submission_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  published_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_messages_root_published ON messages(status, published_at DESC) WHERE parent_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_messages_thread_approved ON messages(root_id, status, published_at ASC) WHERE parent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_pending ON messages(created_at ASC) WHERE status = 'pending';
