/**
 * Coffee Break — private hourly moderation digest.
 * Configure the three GUESTBOOK_* properties in Apps Script Project Settings.
 */
function notificationConfig() {
  const properties = PropertiesService.getScriptProperties()
  const apiUrl = (properties.getProperty('GUESTBOOK_API_URL') || '').trim().replace(/\/+$/, '')
  const token = properties.getProperty('GUESTBOOK_NOTIFICATION_TOKEN') || ''
  const email = (properties.getProperty('GUESTBOOK_NOTIFICATION_EMAIL') || '').trim()

  if (!/^https:\/\/[a-z0-9.-]+$/i.test(apiUrl)) {
    throw new Error('Configure GUESTBOOK_API_URL with the HTTPS address of the Worker.')
  }

  if (!/^[0-9a-f]{64}$/.test(token)) {
    throw new Error('Configure the 64-character GUESTBOOK_NOTIFICATION_TOKEN.')
  }

  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    throw new Error('Configure one recipient in GUESTBOOK_NOTIFICATION_EMAIL.')
  }

  return { properties, apiUrl, token, email }
}

function checkGuestbookNotifications() {
  const lock = LockService.getScriptLock()
  if (!lock.tryLock(1000)) return

  try {
    const { properties, apiUrl, token, email } = notificationConfig()
    const cursorText = properties.getProperty('GUESTBOOK_NOTIFICATION_CURSOR') || '0'
    const cursor = Number(cursorText)

    if (!/^\d{1,16}$/.test(cursorText) || !Number.isSafeInteger(cursor) || cursor < 0) {
      throw new Error('Invalid notification cursor. Check the script properties.')
    }

    const response = UrlFetchApp.fetch(apiUrl + '/internal/notifications/pending?after=' + cursor, {
      method: 'get',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/json',
      },
      followRedirects: false,
      muteHttpExceptions: true,
    })

    const status = response.getResponseCode()

    if (status !== 200) {
      throw new Error('Guestbook notification request failed (HTTP ' + status + ').')
    }

    const summary = JSON.parse(response.getContentText())
    const count = summary.pendingCount
    const next = summary.nextCursor

    if (!Number.isSafeInteger(count) || count < 0 ||
        !Number.isSafeInteger(next) || next < cursor || count > next - cursor) {
      throw new Error('Invalid notification summary.')
    }

    if (count > 0) {
      if (MailApp.getRemainingDailyQuota() < 1) {
        throw new Error('Google email quota exhausted. The digest will be retried.')
      }

      const label = count === 1 ? '1 nova mensagem ou resposta' : count + ' novas mensagens ou respostas'

      MailApp.sendEmail({
        to: email,
        subject: 'Coffee Break — Guestbook',
        body: 'Você possui ' + label + ' aguardando aprovação.\n\n' +
          'Acesse o painel de moderação:\n' + apiUrl + '/admin\n',
        name: 'Coffee Break',
      })
    }

    // Advance only after a successful send, or when there is nothing pending to notify.
    if (next !== cursor) properties.setProperty('GUESTBOOK_NOTIFICATION_CURSOR', String(next))
  } finally {
    lock.releaseLock()
  }
}

function installHourlyNotifications() {
  notificationConfig()

  // Reinstalling replaces only triggers for this handler.
  const handler = 'checkGuestbookNotifications'
  const triggers = ScriptApp.getProjectTriggers().filter(trigger => trigger.getHandlerFunction() === handler)
  const created = ScriptApp.newTrigger(handler).timeBased().everyHours(1).create()

  for (const trigger of triggers) {
    if (trigger.getUniqueId() !== created.getUniqueId()) ScriptApp.deleteTrigger(trigger)
  }
}
