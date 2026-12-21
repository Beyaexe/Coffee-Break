import { error } from '../http'
import type { Env } from '../types'

type NotificationSummary = {
  pendingCount: number
  nextCursor: number
}

export async function pendingNotifications(env: Env, after: number): Promise<NotificationSummary> {
  // Read only events after the cursor. CROSS JOIN preserves the primary-key range-first join order.
  // Both values use one D1 snapshot; a later insert is picked up in the next check.
  const summary = await env.DB.prepare(
    `SELECT
      COUNT(*) AS pendingCount,
      MAX(?1, COALESCE((SELECT MAX(sequence) FROM notification_events), 0)) AS nextCursor
    FROM notification_events n
    CROSS JOIN messages m ON m.id = n.message_id
    WHERE n.sequence > ?1 AND m.status = 'pending'`,
  )
    .bind(after)
    .first<NotificationSummary>()

  if (!summary) error(503, 'unavailable')

  return summary
}
