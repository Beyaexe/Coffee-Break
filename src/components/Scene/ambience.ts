import { audioBase } from './channels'
import { isMuted, onSoundChange } from './sound'

import { visitClimate } from './weather'

// 50 ms of digital silence to unlock the persistent effects element on a gesture.
const silentCue =
  'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA'

type Family = {
  id: string
  sounds: string[]
  min: number
  max: number
  outdoor?: boolean
  recurring?: boolean
  loop?: boolean
}

type EventState = { family: Family; deadline: number; remaining?: number; last: string }

type Slot = {
  media: HTMLAudioElement
  current: EventState | null
  name: string | null
  primed: boolean
  priming: boolean
}

// Independent intervals keep the overall activity restrained while allowing
// tables, reading, entrances and the counter to coexist naturally.
const families: Family[] = [
  { id: 'cup', sounds: ['cup-01', 'cup-02'], min: 50, max: 100, recurring: true },
  { id: 'spoon', sounds: ['spoon-01', 'spoon-02'], min: 90, max: 180, recurring: true },
  { id: 'ice', sounds: ['ice-01', 'ice-02'], min: 130, max: 230, recurring: true },
  { id: 'pouring', sounds: ['pouring-01'], min: 110, max: 230, recurring: true },
  { id: 'steam', sounds: ['steam-01', 'steam-02'], min: 100, max: 220, recurring: true },
  { id: 'page', sounds: ['page-01', 'page-02'], min: 65, max: 135, recurring: true },
  { id: 'writing', sounds: ['writing-01'], min: 180, max: 360, recurring: true },
  { id: 'jar', sounds: ['jar-01'], min: 180, max: 360, recurring: true },
  { id: 'steps', sounds: ['footsteps-01', 'footsteps-02'], min: 60, max: 135, recurring: true },
  { id: 'door', sounds: ['entry-01', 'entry-02'], min: 120, max: 180 },
  { id: 'chair', sounds: ['chair-01', 'chair-02'], min: 180, max: 300 },
  { id: 'glass', sounds: ['glass-door-01'], min: 150, max: 300 },
  { id: 'espresso', sounds: ['espresso-01'], min: 180, max: 330 },
  { id: 'grinder', sounds: ['grinder-01'], min: 240, max: 420 },
  { id: 'blender', sounds: ['blender-01'], min: 180, max: 330 },
  { id: 'gust', sounds: ['wind-gust-01'], min: 110, max: 190, outdoor: true },
]
// Final expansion published in the R2 bucket.
const finalSoundsPublished = true
const finalFamilies: Family[] = [
  { id: 'computer', sounds: ['computer-01'], min: 100, max: 190, recurring: true },
  { id: 'cash-register', sounds: ['cash-register-01'], min: 180, max: 330 },
  { id: 'wood-drawer', sounds: ['wood-drawer-01'], min: 145, max: 260 },
  { id: 'sink', sounds: ['sink-01'], min: 160, max: 290, recurring: true },
  { id: 'book', sounds: ['book-01'], min: 110, max: 210, recurring: true },
]
const wildlife = [
  {
    start: 0,
    end: 5,
    family: { id: 'nature', sounds: ['owl-01', 'owl-02'], min: 25, max: 45, outdoor: true },
  },
  {
    start: 5,
    end: 18,
    family: { id: 'nature', sounds: ['bird-01', 'bird-02'], min: 25, max: 45, outdoor: true },
  },
  {
    start: 18,
    end: 24,
    family: { id: 'nature', sounds: ['cicada-01'], min: 60, max: 100, outdoor: true, loop: true },
  },
]

function wildlifeFor(hour: number): Family {
  return wildlife.find((period) => hour >= period.start && hour < period.end)!.family
}

let effectiveHour = new Date().getHours()
const periodListeners = new Set<(family: Family) => void>()

export function setAmbienceHour(hour: number) {
  const previous = wildlifeFor(effectiveHour)

  effectiveHour = hour
  const current = wildlifeFor(hour)

  if (current !== previous) periodListeners.forEach((listener) => listener(current))
}

const immediateFamilies = ['cup', 'spoon', 'page', 'steps']
const intensiveFamilies = new Set(['espresso', 'grinder', 'blender', 'steam', 'sink'])
const quietFamilies = new Set(['cup', 'spoon', 'page', 'steps', 'book', 'computer', 'writing'])
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)]
// Rates are multipliers over the per-family reference intervals.
const recurringRate = 1.1 * 1.2
const rareRate = 1.05
const delayFor = (family: Family) =>
  (randomBetween(family.min, family.max) * 1000) /
  (family.outdoor ? 1 : family.recurring ? recurringRate : rareRate)
const soundUrl = (folder: string, name: string) => `${audioBase}sounds/${folder}/${name}-soft.m4a`

// One deadline timer and a small reusable native media pool. A recording
// occupies a channel only while it plays; other families retain their deadlines.
export function mountAmbience(
  music: HTMLAudioElement,
  weather: HTMLAudioElement,
  clock: HTMLAudioElement,
  effects: HTMLAudioElement[],
  extended = finalSoundsPublished,
) {
  const climate = visitClimate()
  const beds = [
    { media: weather, source: soundUrl('ambience', climate), withRadio: climate === 'rain-window' },
    { media: clock, source: soundUrl('ambience', 'wall-clock'), withRadio: false },
  ]
  const slots: Slot[] = effects.map((media) => ({
    media,
    current: null,
    name: null,
    primed: false,
    priming: false,
  }))
  const catalog = extended ? [...families, ...finalFamilies, wildlifeFor(effectiveHour)] : families
  const states: EventState[] = catalog.map((family) => ({ family, deadline: Infinity, last: '' }))
  const nature = states.find((state) => state.family.id === 'nature')
  const steps = states.find((state) => state.family.id === 'steps')!
  let stepFollowUp = Infinity
  let nextCafeStart = 0
  let quietAt = Infinity
  const waiting = new Set<HTMLAudioElement>()
  const pending = new Map<HTMLAudioElement, number>()
  const radioPlaying = () => !music.paused && !music.ended && !music.error
  let radioActive = radioPlaying()
  let active = false
  let generation = 0
  let playAttempt = 0
  let timer: number | undefined

  for (const { media } of [...beds, ...slots]) media.volume = 1

  function playable() {
    return active && !isMuted() && !document.hidden
  }

  function play(media: HTMLAudioElement, fromGesture = false) {
    const inFlight = pending.has(media)

    if (!playable() || media.error || (!media.paused && !inFlight) || (inFlight && !fromGesture))
      return

    waiting.delete(media)
    const token = ++playAttempt
    const slot = slots.find((item) => item.media === media)

    pending.set(media, token)
    void media
      .play()
      .then(() => {
        if (pending.get(media) !== token) return

        pending.delete(media)

        if (slot) slot.primed = true
        if (!playable()) media.pause()
      })
      .catch((error: DOMException) => {
        if (pending.get(media) !== token) return

        pending.delete(media)

        if (!playable()) return
        if (error.name === 'NotAllowedError') waiting.add(media)
        else if (slot) finishEffect(slot)
      })
  }

  function deadlineFor(state: EventState) {
    return state === steps ? Math.min(state.deadline, stepFollowUp) : state.deadline
  }

  function recordingActive(name: string) {
    return slots.some((slot) => slot.name === name)
  }

  function linkedWalk(state: EventState) {
    return state === steps && stepFollowUp <= state.deadline
  }

  function canStartCafe(state: EventState, cafe: EventState[]) {
    if (state.family.outdoor) return true

    const intense = intensiveFamilies.has(state.family.id)
    const hasIntense = cafe.some((item) => intensiveFamilies.has(item.family.id))

    if (intense && hasIntense) return false
    if (cafe.length < 2) return true

    return cafe.length === 2 && !intense && !hasIntense
  }

  function schedule() {
    window.clearTimeout(timer)

    if (!playable() || radioActive || slots.every((slot) => slot.current)) return

    const cafe = slots.flatMap((slot) =>
      slot.current && !slot.current.family.outdoor ? [slot.current] : [],
    )
    let gentle: EventState | undefined
    // Only borrow one near-due, quiet family after an actual lull. Long
    // gaps remain possible; there is no extra event or periodic watchdog.
    if (!cafe.length && Number.isFinite(quietAt)) {
      for (const state of states) {
        if (!quietFamilies.has(state.family.id) || state.deadline > quietAt + 12_000) continue
        if (!gentle || state.deadline < gentle.deadline) gentle = state
      }
    }

    let selected: EventState | undefined
    let nextDeadline = Infinity
    let originalDeadline = Infinity

    for (const state of states) {
      if (slots.some((slot) => slot.current === state)) continue
      if (state.family.sounds.every(recordingActive) || !canStartCafe(state, cafe)) continue

      const due = deadlineFor(state)
      const softened = state === gentle ? Math.min(due, quietAt) : due
      const startAt =
        state.family.outdoor || linkedWalk(state) ? softened : Math.max(softened, nextCafeStart)

      if (
        !Number.isFinite(startAt) ||
        startAt > nextDeadline ||
        (startAt === nextDeadline && due >= originalDeadline)
      )
        continue

      selected = state
      nextDeadline = startAt
      originalDeadline = due
    }
    if (selected) {
      const state = selected

      timer = window.setTimeout(
        () => startEffect(state),
        Math.max(0, nextDeadline - performance.now()),
      )
    }
  }

  function startEffect(state: EventState) {
    if (!playable() || radioActive) return
    if (slots.some((slot) => slot.current === state)) {
      schedule()

      return
    }

    const slot =
      slots.find((item) => !item.current && item.primed) ?? slots.find((item) => !item.current)

    if (!slot) return

    const available = state.family.sounds.filter((name) => !recordingActive(name))

    if (!available.length) {
      schedule()

      return
    }
    if (slot.priming) clearEffect(slot)

    slot.current = state
    const now = performance.now()

    if (!state.family.outdoor) {
      nextCafeStart = now + randomBetween(1500, 3000)
      quietAt = now + randomBetween(28_000, 42_000)
    }
    if (state.family.loop) {
      state.deadline = Infinity
    } else if (state === steps && stepFollowUp <= state.deadline) {
      stepFollowUp = Infinity
      // An independent step due shortly after this entrance is covered by
      // the same walk; an independent deadline farther away is preserved.
      if (state.deadline <= now + 10_000) state.deadline = now + delayFor(state.family)
    } else {
      state.deadline = now + delayFor(state.family)

      if (state === steps && stepFollowUp <= now + 1000) stepFollowUp = Infinity
    }

    const variants = available.filter((name) => name !== state.last)
    const name = pick(variants.length ? variants : available)

    state.last = name
    slot.name = name
    const media = slot.media

    media.loop = Boolean(state.family.loop)
    media.src = soundUrl('effects', name)
    media.playbackRate =
      state.family.id === 'door' || state === nature ? 1 : randomBetween(0.96, 1.04)
    media.preservesPitch = false
    play(media)
    schedule()
  }

  function clearEffect(slot: Slot) {
    slot.priming = false
    waiting.delete(slot.media)
    pending.delete(slot.media)
    slot.media.pause()
    slot.media.loop = false
    slot.media.removeAttribute('src')
    slot.media.load()
    slot.current = null
    slot.name = null
  }

  function finishEffect(slot: Slot, ended = false) {
    const state = slot.current

    if (!state) return

    clearEffect(slot)
    const now = performance.now()

    if (state.family.loop || state.deadline <= now) state.deadline = now + delayFor(state.family)
    if (state === steps && Number.isFinite(stepFollowUp)) {
      stepFollowUp = Math.max(stepFollowUp, now + 350)
    }
    // Roll once only on the natural completion of the bell and door.
    // If a standalone walk is active, the linked walk waits for that family.
    if (ended && state.family.id === 'door' && playable() && !radioActive && Math.random() < 0.5) {
      stepFollowUp = Math.min(stepFollowUp, now + randomBetween(350, 900))
    }

    schedule()
  }

  function suspend(state: EventState, now: number) {
    if (Number.isFinite(state.deadline)) state.remaining = Math.max(0, state.deadline - now)

    state.deadline = Infinity
  }

  function resume(state: EventState, now: number) {
    if (Number.isFinite(state.deadline)) return

    const delay = state.remaining ?? delayFor(state.family)
    // On a fresh visit, stagger the first common deadlines across the
    // interval instead of giving every family a full initial waiting time.
    const first = state.family.recurring && state.remaining === undefined && !state.last

    state.deadline =
      now +
      (state.family.loop ? 0 : first ? Math.max(18_000, delay * randomBetween(0.35, 0.8)) : delay)
    state.remaining = undefined
  }

  function suspendCafe(now: number) {
    for (const state of states) suspend(state, now)

    stepFollowUp = Infinity
  }

  function resumeCafe(now: number, prompt: boolean) {
    for (const state of states) resume(state, now)
    if (prompt) {
      nextCafeStart = now
      quietAt = now + randomBetween(28_000, 42_000)
      // Two gentle, independent opportunities after a pause or return.
      // Preserve all other deadlines, including the rare events.
      const candidates = states.filter((state) => immediateFamilies.includes(state.family.id))
      const first = pick(candidates)
      const second = pick(candidates.filter((state) => state !== first))

      first.deadline = Math.min(first.deadline, now + randomBetween(3000, 6000))
      second.deadline = Math.min(second.deadline, now + randomBetween(10_000, 16_000))
    }
  }

  function pause() {
    ++generation
    window.clearTimeout(timer)
    waiting.clear()
    pending.clear()
    const now = performance.now()

    states.forEach((state) => suspend(state, now))
    stepFollowUp = Infinity
    beds.forEach(({ media }) => media.pause())
    slots.forEach(clearEffect)
    active = false
  }

  function syncBeds(fromGesture = false) {
    for (const { media, source, withRadio } of beds) {
      if (radioActive && !withRadio) {
        waiting.delete(media)
        pending.delete(media)
        media.pause()
        continue
      }
      if (media.getAttribute('src') !== source) media.src = source

      play(media, fromGesture)
    }
  }

  function sync() {
    if (isMuted() || document.hidden) {
      if (active) pause()

      return
    }
    if (active) {
      waiting.forEach((media) => play(media))

      return
    }

    active = true
    const now = performance.now()

    radioActive = radioPlaying()

    if (!radioActive) resumeCafe(now, true)

    syncBeds()
    schedule()

    if (navigator.userActivation?.isActive) slots.forEach(primeEffect)
  }

  function syncRadio() {
    const playing = radioPlaying()

    if (radioActive === playing) return

    radioActive = playing

    if (!playable()) return

    const now = performance.now()

    if (playing) {
      suspendCafe(now)

      for (const slot of slots) {
        if (slot.current) clearEffect(slot)
      }
    } else {
      resumeCafe(now, true)
    }

    syncBeds()
    schedule()
  }

  function mediaError(event: Event) {
    const media = event.currentTarget as HTMLAudioElement

    if (media.getAttribute('src') && media.error) {
      console.warn(
        '[Coffee Break] Ambient audio unavailable:',
        media.getAttribute('src'),
        media.error.code,
      )
    }

    const slot = slots.find((item) => item.media === media)

    if (slot) finishEffect(slot)
  }

  function primeEffect(slot: Slot) {
    if (slot.primed || slot.priming || slot.current || !playable()) return

    slot.priming = true
    const token = generation

    slot.media.src = silentCue
    void slot.media
      .play()
      .then(() => {
        if (generation !== token || !slot.priming) return

        slot.primed = true
        clearEffect(slot)
      })
      .catch(() => {
        if (generation === token && slot.priming) clearEffect(slot)
      })
  }

  function gesture(event: Event) {
    if (!event.isTrusted || !playable()) return
    if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return
    // Retry pending native requests inside the trusted event itself. A
    // rejection from an earlier autoplay attempt may settle after this gesture.
    syncBeds(true)

    for (const slot of slots) {
      if (slot.current) play(slot.media, true)
      else primeEffect(slot)
    }
  }

  const endListeners = slots.map((slot) => () => finishEffect(slot, true))

  slots.forEach((slot, index) => {
    slot.media.addEventListener('ended', endListeners[index])
    slot.media.addEventListener('error', mediaError)
  })
  beds.forEach(({ media }) => media.addEventListener('error', mediaError))
  const radioEvents = ['play', 'playing', 'pause', 'ended', 'error']

  radioEvents.forEach((event) => music.addEventListener(event, syncRadio))
  document.addEventListener('visibilitychange', sync)
  document.addEventListener('click', gesture, true)
  document.addEventListener('touchend', gesture, true)
  document.addEventListener('keydown', gesture, true)

  function syncWildlife(family: Family) {
    if (!nature || nature.family === family) return
    for (const slot of slots) if (slot.current === nature) clearEffect(slot)

    nature.family = family
    nature.last = ''
    nature.deadline = Infinity
    nature.remaining = undefined

    if (playable() && !radioActive) resume(nature, performance.now())

    schedule()
  }

  if (nature) periodListeners.add(syncWildlife)

  const unsubscribe = onSoundChange(sync)

  sync()

  return () => {
    unsubscribe()
    periodListeners.delete(syncWildlife)
    document.removeEventListener('visibilitychange', sync)
    document.removeEventListener('click', gesture, true)
    document.removeEventListener('touchend', gesture, true)
    document.removeEventListener('keydown', gesture, true)
    slots.forEach((slot, index) => {
      slot.media.removeEventListener('ended', endListeners[index])
      slot.media.removeEventListener('error', mediaError)
    })
    beds.forEach(({ media }) => media.removeEventListener('error', mediaError))
    radioEvents.forEach((event) => music.removeEventListener(event, syncRadio))
    pause()

    for (const { media } of beds) {
      media.removeAttribute('src')
      media.load()
    }
  }
}
