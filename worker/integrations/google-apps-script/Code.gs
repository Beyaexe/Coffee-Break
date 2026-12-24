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
  try {
    checkModerationNotifications()
  } finally {
    checkRewardNotifications()
  }
}

function checkModerationNotifications() {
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

// Same private Apps Script project and hourly trigger, with a separate reward capability.
function checkRewardNotifications() {
  const properties = PropertiesService.getScriptProperties()
  const rewardToken = properties.getProperty('REWARD_NOTIFICATION_TOKEN') || ''
  if (!rewardToken) return
  if (!/^[0-9a-f]{64}$/.test(rewardToken)) throw new Error('Configure REWARD_NOTIFICATION_TOKEN.')

  const lock = LockService.getScriptLock()
  if (!lock.tryLock(1000)) return
  try {
    const { apiUrl, email } = notificationConfig()
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    function fetchReward(path, payload) {
      const options = {
        method: payload ? 'post' : 'get',
        headers: { Authorization: 'Bearer ' + rewardToken, Accept: 'application/json' },
        followRedirects: false,
        muteHttpExceptions: true,
      }
      if (payload) {
        options.contentType = 'application/json'
        options.payload = JSON.stringify(payload)
      }
      const response = UrlFetchApp.fetch(apiUrl + '/internal/rewards/' + path, options)
      if (response.getResponseCode() !== 200)
        throw new Error('Reward notification request failed (HTTP ' + response.getResponseCode() + ').')
      return JSON.parse(response.getContentText())
    }
    function acknowledge(id) {
      if (!uuid.test(id)) throw new Error('Invalid reward receipt.')
      if (fetchReward('ack', { id }).status !== 'delivered') throw new Error('Invalid reward acknowledgement.')
      properties.deleteProperty('REWARD_DELIVERED_ID')
    }

    // If an email was sent but the acknowledgement failed, retry only the acknowledgement.
    const previous = properties.getProperty('REWARD_DELIVERED_ID')
    if (previous) acknowledge(previous)

    const result = fetchReward('pending')
    if (!Array.isArray(result.requests) || result.requests.length > 10) throw new Error('Invalid reward queue.')
    for (const item of result.requests) {
      if (!item || typeof item.id !== 'string' || !uuid.test(item.id) ||
          typeof item.email !== 'string' || typeof item.body !== 'string' ||
          typeof item.created_at !== 'string') throw new Error('Invalid reward request.')
      if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Google email quota exhausted. Rewards will be retried.')
      MailApp.sendEmail({
        to: email,
        subject: 'Coffee Break — A Favor from the House',
        body: 'Um visitante resgatou o brinde da casa.\n\n' +
          'E-mail informado: ' + item.email + '\n' +
          'Pedido:\n' + item.body + '\n\n' +
          'Recebido em: ' + item.created_at + '\n' +
          'Referência: ' + item.id,
        name: 'Coffee Break',
      })
      properties.setProperty('REWARD_DELIVERED_ID', item.id)
      acknowledge(item.id)
    }
  } finally {
    lock.releaseLock()
  }
}
