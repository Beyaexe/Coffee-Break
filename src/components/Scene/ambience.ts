import { audioBase } from './channels'
import { isMuted, onSoundChange } from './sound'

let climate: 'rain-window' | 'wind' | undefined

function visitClimate() {
  if (climate) return climate
  const requested = new URLSearchParams(location.search).get('clima')
  if (requested === 'chuva') return climate = 'rain-window'
  if (requested === 'vento') return climate = 'wind'
  return climate = Math.random() < .3 ? 'rain-window' : 'wind'
}

// 50 ms of digital silence to unlock the persistent effects element on a gesture.
const silentCue = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA'

type Family = {
  id: string
  sounds: string[]
  min: number
  max: number
  radio?: boolean
  recurring?: boolean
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
  { id: 'gust', sounds: ['wind-gust-01'], min: 110, max: 190, radio: true },
]
const immediateFamilies = ['cup', 'spoon', 'page', 'steps']
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)]
const delayFor = (family: Family) => randomBetween(family.min, family.max) * 1000 / (family.recurring ? 1.10 : 1)
const soundUrl = (folder: string, name: string) => `${audioBase}sounds/${folder}/${name}-soft.m4a`

// One deadline timer and a small reusable native media pool. A recording
// occupies a channel only while it plays; other families retain their deadlines.
export function mountAmbience(music: HTMLAudioElement, weather: HTMLAudioElement, clock: HTMLAudioElement,
  effects: HTMLAudioElement[]) {
  const beds = [
    { media: weather, source: soundUrl('ambience', visitClimate()) },
    { media: clock, source: soundUrl('ambience', 'wall-clock') },
  ]
  const slots: Slot[] = effects.map(media => ({ media, current: null, name: null, primed: false, priming: false }))
  const states: EventState[] = families.map(family => ({family, deadline: Infinity, last: ''}))
  const gust = states.find(state => state.family.radio)!
  const steps = states.find(state => state.family.id === 'steps')!
  let stepFollowUp = Infinity
  let started = false
  const waiting = new Set<HTMLAudioElement>()
  const pending = new Map<HTMLAudioElement, number>()
  const radioPlaying = () => !music.paused && !music.ended && !music.error
  let radioActive = radioPlaying()
  let active = false
  let generation = 0
  let playAttempt = 0
  let timer: number | undefined
  for (const {media} of [...beds, ...slots]) media.volume = 1

  function playable() { return active && !isMuted() && !document.hidden }

  function play(media: HTMLAudioElement, fromGesture = false) {
    const inFlight = pending.has(media)
    if (!playable() || media.error || (!media.paused && !inFlight) || (inFlight && !fromGesture)) return
    waiting.delete(media)
    const token = ++playAttempt
    const slot = slots.find(item => item.media === media)
    pending.set(media, token)
    void media.play().then(() => {
      if (pending.get(media) !== token) return
      pending.delete(media)
      if (slot) slot.primed = true
      if (!playable()) media.pause()
    }).catch((error: DOMException) => {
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
    return slots.some(slot => slot.name === name)
  }

  function schedule() {
    window.clearTimeout(timer)
    if (!playable() || slots.every(slot => slot.current)) return
    let selected: EventState | undefined
    let nextDeadline = Infinity
    for (const state of states) {
      const due = deadlineFor(state)
      if (due >= nextDeadline || slots.some(slot => slot.current === state)) continue
      if (radioActive && !state.family.radio) continue
      if (state.family.sounds.every(recordingActive)) continue
      selected = state
      nextDeadline = due
    }
    if (selected) {
      const state = selected
      timer = window.setTimeout(() => startEffect(state), Math.max(0, nextDeadline - performance.now()))
    }
  }

  function startEffect(state: EventState) {
    if (!playable() || (radioActive && !state.family.radio)) return
    if (slots.some(slot => slot.current === state)) {
      schedule()
      return
    }
    const slot = slots.find(item => !item.current && item.primed) ?? slots.find(item => !item.current)
    if (!slot) return
    const available = state.family.sounds.filter(name => !recordingActive(name))
    if (!available.length) {
      schedule()
      return
    }
    if (slot.priming) clearEffect(slot)
    slot.current = state
    const now = performance.now()
    if (state === steps && stepFollowUp <= state.deadline) {
      stepFollowUp = Infinity
      // An independent step due shortly after this entrance is covered by
      // the same walk; an independent deadline farther away is preserved.
      if (state.deadline <= now + 10_000) state.deadline = now + delayFor(state.family)
    } else {
      state.deadline = now + delayFor(state.family)
      if (state === steps && stepFollowUp <= now + 1000) stepFollowUp = Infinity
    }
    const variants = available.filter(name => name !== state.last)
    const name = pick(variants.length ? variants : available)
    state.last = name
    slot.name = name
    const media = slot.media
    media.src = soundUrl('effects', name)
    media.playbackRate = state.family.id === 'door' ? 1 : randomBetween(.96, 1.04)
    media.preservesPitch = false
    play(media)
    schedule()
  }

  function clearEffect(slot: Slot) {
    slot.priming = false
    waiting.delete(slot.media)
    pending.delete(slot.media)
    slot.media.pause()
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
    if (state.deadline <= now) state.deadline = now + delayFor(state.family)
    if (state === steps && Number.isFinite(stepFollowUp)) {
      stepFollowUp = Math.max(stepFollowUp, now + 350)
    }
    // Roll once only on the natural completion of the bell and door.
    // If a standalone walk is active, the linked walk waits for that family.
    if (ended && state.family.id === 'door' && playable() && !radioActive && Math.random() < .5) {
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
    state.deadline = now + (state.remaining ?? delayFor(state.family))
    state.remaining = undefined
  }

  function suspendCafe(now: number) {
    for (const state of states) if (!state.family.radio) suspend(state, now)
    stepFollowUp = Infinity
  }

  function resumeCafe(now: number, prompt: boolean) {
    for (const state of states) if (!state.family.radio) resume(state, now)
    if (prompt) {
      const first = pick(states.filter(state => immediateFamilies.includes(state.family.id)))
      first.deadline = Math.min(first.deadline, now + randomBetween(4000, 8000))
    }
  }

  function pause() {
    ++generation
    window.clearTimeout(timer)
    waiting.clear()
    pending.clear()
    const now = performance.now()
    states.forEach(state => suspend(state, now))
    stepFollowUp = Infinity
    beds.forEach(({media}) => media.pause())
    slots.forEach(clearEffect)
    active = false
  }

  function sync() {
    if (isMuted() || document.hidden) {
      if (active) pause()
      return
    }
    if (active) {
      waiting.forEach(media => play(media))
      return
    }
    active = true
    const now = performance.now()
    radioActive = radioPlaying()
    if (!radioActive) resumeCafe(now, !started)
    resume(gust, now)
    started = true
    for (const {media,source} of beds) {
      if (media.getAttribute('src') !== source) media.src = source
      play(media)
    }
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
        if (slot.current && !slot.current.family.radio) clearEffect(slot)
      }
    } else {
      resumeCafe(now, true)
    }
    schedule()
  }

  function mediaError(event: Event) {
    const media = event.currentTarget as HTMLAudioElement
    if (media.getAttribute('src') && media.error) {
      console.warn('[Coffee Break] Ambient audio unavailable:', media.getAttribute('src'), media.error.code)
    }
    const slot = slots.find(item => item.media === media)
    if (slot) finishEffect(slot)
  }

  function primeEffect(slot: Slot) {
    if (slot.primed || slot.priming || slot.current || !playable()) return
    slot.priming = true
    const token = generation
    slot.media.src = silentCue
    void slot.media.play().then(() => {
      if (generation !== token || !slot.priming) return
      slot.primed = true
      clearEffect(slot)
    }).catch(() => {
      if (generation === token && slot.priming) clearEffect(slot)
    })
  }

  function gesture(event: Event) {
    if (!event.isTrusted || !playable()) return
    if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return
    // Retry pending native requests inside the trusted event itself. A
    // rejection from an earlier autoplay attempt may settle after this gesture.
    for (const {media} of beds) play(media, true)
    for (const slot of slots) {
      if (slot.current) play(slot.media, true)
      else primeEffect(slot)
    }
  }

  const endListeners = slots.map(slot => () => finishEffect(slot, true))
  slots.forEach((slot,index) => {
    slot.media.addEventListener('ended', endListeners[index])
    slot.media.addEventListener('error', mediaError)
  })
  beds.forEach(({media}) => media.addEventListener('error', mediaError))
  const radioEvents = ['play', 'playing', 'pause', 'ended', 'error']
  radioEvents.forEach(event => music.addEventListener(event, syncRadio))
  document.addEventListener('visibilitychange', sync)
  document.addEventListener('click', gesture, true)
  document.addEventListener('touchend', gesture, true)
  document.addEventListener('keydown', gesture, true)
  const unsubscribe = onSoundChange(sync)
  sync()
  return () => {
    unsubscribe()
    document.removeEventListener('visibilitychange', sync)
    document.removeEventListener('click', gesture, true)
    document.removeEventListener('touchend', gesture, true)
    document.removeEventListener('keydown', gesture, true)
    slots.forEach((slot,index) => {
      slot.media.removeEventListener('ended', endListeners[index])
      slot.media.removeEventListener('error', mediaError)
    })
    beds.forEach(({media}) => media.removeEventListener('error', mediaError))
    radioEvents.forEach(event => music.removeEventListener(event, syncRadio))
    pause()
    for (const {media} of beds) {
      media.removeAttribute('src')
      media.load()
    }
  }
}
