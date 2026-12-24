import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

const script = readFileSync(
  new URL('../integrations/google-apps-script/Code.gs', import.meta.url),
  'utf8',
)

function harness() {
  const properties = new Map([
    ['GUESTBOOK_API_URL', 'https://example.workers.dev'],
    ['GUESTBOOK_NOTIFICATION_TOKEN', 'a'.repeat(64)],
    ['GUESTBOOK_NOTIFICATION_EMAIL', 'owner@example.com'],
  ])
  const emails: { to: string; subject: string; body: string }[] = []
  const requests: {
    url: string
    options: { headers: Record<string, string>; followRedirects: boolean }
  }[] = []
  let summary = { pendingCount: 2, nextCursor: 3 }
  let httpStatus = 200
  let ackFails = false
  const rewardRequests: { id: string; email: string; body: string; created_at: string }[] = []
  let sendFails = false
  let quota = 100
  let locked = false
  let triggerCount = 0

  const context = createContext({
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key: string) => properties.get(key) ?? null,
        setProperty: (key: string, value: string) => properties.set(key, value),
        deleteProperty: (key: string) => properties.delete(key),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => {
          if (locked) return false
          locked = true
          return true
        },
        releaseLock: () => {
          locked = false
        },
      }),
    },
    UrlFetchApp: {
      fetch: (url: string, options: (typeof requests)[number]['options']) => {
        requests.push({ url, options })
        if (url.endsWith('/internal/rewards/pending')) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ requests: rewardRequests }) }
        if (url.endsWith('/internal/rewards/ack')) {
          if (ackFails) return { getResponseCode: () => 503, getContentText: () => '{}' }
          const id = JSON.parse((options as unknown as { payload: string }).payload).id
          const index = rewardRequests.findIndex((item) => item.id === id)
          if (index >= 0) rewardRequests.splice(index, 1)
          return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ status: 'delivered' }) }
        }
        return { getResponseCode: () => httpStatus, getContentText: () => JSON.stringify(summary) }
      },
    },
    MailApp: {
      getRemainingDailyQuota: () => quota,
      sendEmail: (email: (typeof emails)[number]) => {
        if (sendFails) throw new Error('send failed')
        emails.push(email)
      },
    },
    ScriptApp: {
      getProjectTriggers: () =>
        Array.from({ length: triggerCount }, (_, index) => ({
          getHandlerFunction: () => 'checkGuestbookNotifications',
          getUniqueId: () => String(index),
        })),
      newTrigger: (handler: string) => ({
        timeBased: () => ({
          everyHours: (hours: number) => ({
            create: () => {
              expect(handler).toBe('checkGuestbookNotifications')
              expect(hours).toBe(1)
              const id = String(triggerCount++)
              return { getUniqueId: () => id }
            },
          }),
        }),
      }),
      deleteTrigger: () => {
        triggerCount--
      },
    },
  })

  runInContext(script, context)
  return {
    emails,
    requests,
    rewardRequests,
    checkRewards: () => runInContext('checkRewardNotifications()', context),
    failAck: (value: boolean) => { ackFails = value },
    properties,
    check: () => runInContext('checkGuestbookNotifications()', context),
    install: () => runInContext('installHourlyNotifications()', context),
    setSummary: (value: typeof summary) => {
      summary = value
    },
    setHttpStatus: (value: number) => {
      httpStatus = value
    },
    failSend: (value: boolean) => {
      sendFails = value
    },
    setQuota: (value: number) => {
      quota = value
    },
    triggerCount: () => triggerCount,
  }
}

test('Apps Script sends one private digest and advances only after success', () => {
  const app = harness()
  app.check()
  expect(app.emails).toHaveLength(1)
  expect(app.emails[0]?.to).toBe('owner@example.com')
  expect(app.emails[0]?.body).toContain('2 novas mensagens ou respostas')
  expect(app.emails[0]?.body).toContain('https://example.workers.dev/admin')
  expect(app.properties.get('GUESTBOOK_NOTIFICATION_CURSOR')).toBe('3')
  expect(app.requests[0]?.url).toEndWith('?after=0')
  expect(app.requests[0]?.options.headers.Authorization).toBe('Bearer ' + 'a'.repeat(64))
  expect(app.requests[0]?.options.followRedirects).toBe(false)

  app.setSummary({ pendingCount: 0, nextCursor: 3 })
  app.check()
  expect(app.emails).toHaveLength(1)
  expect(app.requests[1]?.url).toEndWith('?after=3')

  app.setSummary({ pendingCount: 1, nextCursor: 4 })
  app.failSend(true)
  expect(app.check).toThrow()
  expect(app.properties.get('GUESTBOOK_NOTIFICATION_CURSOR')).toBe('3')

  app.failSend(false)
  app.check()
  expect(app.emails).toHaveLength(2)
  expect(app.properties.get('GUESTBOOK_NOTIFICATION_CURSOR')).toBe('4')
})

test('Apps Script keeps the cursor on invalid responses, HTTP errors or quota exhaustion', () => {
  const app = harness()
  app.setHttpStatus(302)
  expect(app.check).toThrow()
  app.setHttpStatus(200)
  app.setSummary({ pendingCount: 2, nextCursor: 1 })
  expect(app.check).toThrow()
  app.setSummary({ pendingCount: 1, nextCursor: 1 })
  app.setQuota(0)
  expect(app.check).toThrow()
  expect(app.properties.get('GUESTBOOK_NOTIFICATION_CURSOR')).toBeUndefined()
  expect(app.emails).toHaveLength(0)
})

test('Apps Script installation creates one hourly trigger and is repeatable', () => {
  const app = harness()
  app.install()
  expect(app.triggerCount()).toBe(1)
  app.install()
  expect(app.triggerCount()).toBe(1)
})


test('reward email uses the configured owner and shares the existing trigger without duplicate sends after ack failure', () => {
  const app = harness()
  app.properties.set('REWARD_NOTIFICATION_TOKEN', 'c'.repeat(64))
  app.setSummary({ pendingCount: 0, nextCursor: 0 })
  const item = { id: crypto.randomUUID(), email: 'visitor@example.com', body: 'My request <script>plain text</script>', created_at: new Date().toISOString() }
  app.rewardRequests.push(item)
  app.failAck(true)
  expect(app.check).toThrow()
  expect(app.emails).toHaveLength(1)
  expect(app.emails[0]?.to).toBe('owner@example.com')
  expect(app.emails[0]?.body).toContain(item.email)
  expect(app.emails[0]?.body).toContain(item.body)
  expect(app.properties.get('REWARD_DELIVERED_ID')).toBe(item.id)
  app.failAck(false)
  app.check()
  expect(app.emails).toHaveLength(1)
  expect(app.rewardRequests).toHaveLength(0)
  expect(app.properties.get('REWARD_DELIVERED_ID')).toBeUndefined()
  expect(app.requests.find((entry) => entry.url.endsWith('/internal/rewards/pending'))?.options.headers.Authorization).toBe('Bearer ' + 'c'.repeat(64))
})

test('reward mail failure or quota exhaustion retains pending request for the next check', () => {
  const app = harness()
  app.properties.set('REWARD_NOTIFICATION_TOKEN', 'c'.repeat(64))
  app.rewardRequests.push({ id: crypto.randomUUID(), email: 'visitor@example.com', body: 'Hello', created_at: new Date().toISOString() })
  app.setQuota(0)
  expect(app.checkRewards).toThrow()
  app.setQuota(100)
  app.failSend(true)
  expect(app.checkRewards).toThrow()
  expect(app.rewardRequests).toHaveLength(1)
  expect(app.properties.get('REWARD_DELIVERED_ID')).toBeUndefined()
  app.failSend(false)
  app.checkRewards()
  expect(app.emails).toHaveLength(1)
  expect(app.rewardRequests).toHaveLength(0)
})
