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
  let sendFails = false
  let quota = 100
  let locked = false
  let triggerCount = 0

  const context = createContext({
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key: string) => properties.get(key) ?? null,
        setProperty: (key: string, value: string) => properties.set(key, value),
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
