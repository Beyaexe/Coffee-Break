export interface Env {
  DB: D1Database
  READ_LIMIT: RateLimit
  WRITE_LIMIT: RateLimit
  TURNSTILE_SECRET_KEY?: string
  ALLOWED_ORIGINS: string
  ADMIN_ACCESS_AUD?: string
  ADMIN_EMAIL?: string
  ADMIN_DISPLAY_NAME?: string
  GUESTBOOK_NOTIFICATION_TOKEN?: string
  REWARD_NOTIFICATION_TOKEN?: string
  GUESTBOOK_WRITES?: string
}

export type Status = 'pending' | 'approved' | 'rejected'

export type Submission = {
  name: string
  body: string
  nameColor: number
  parent: string | null
  submissionId: string
  token: string
}
