-- Stable sequence of visitor submissions for the private notification digest.
CREATE TABLE IF NOT EXISTS notification_events (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id TEXT NOT NULL UNIQUE REFERENCES messages(id) ON DELETE CASCADE
);

-- Existing pending submissions should appear in the first digest.
INSERT OR IGNORE INTO notification_events(message_id)
SELECT id FROM messages WHERE status = 'pending' ORDER BY created_at, id;

CREATE TRIGGER IF NOT EXISTS record_pending_notification
AFTER INSERT ON messages WHEN NEW.status = 'pending'
BEGIN
  INSERT INTO notification_events(message_id) VALUES (NEW.id);
END;
