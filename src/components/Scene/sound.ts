// Shared by the HTML controls and future audio sources, independent of WebGL.
const key = 'coffee-break.muted.v1'
const listeners = new Set<() => void>()
const silenced = new Set<HTMLMediaElement>()
let muted = false

try {
  muted = localStorage.getItem(key) === '1'
} catch {
  /* Session only */
}

export function isMuted() {
  return muted
}

export function onSoundChange(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function silence(media: HTMLMediaElement) {
  if (!media.muted) {
    silenced.add(media)
    media.muted = true
  }
}

function restore() {
  for (const media of silenced) media.muted = false

  silenced.clear()
}

function apply() {
  if (muted) document.querySelectorAll<HTMLMediaElement>('audio,video').forEach(silence)
  else restore()
}

let blocked = false
const display = new Set<() => void>()

export function soundOff() {
  return blocked || muted
}

export function onIndicator(listener: () => void) {
  display.add(listener)

  return () => {
    display.delete(listener)
  }
}

export function setBlocked(value: boolean) {
  blocked = value
  display.forEach((listener) => listener())
}

export function toggleMute() {
  if (blocked && !muted) {
    setBlocked(false)
    listeners.forEach((listener) => listener())

    return
  }

  muted = !muted
  setBlocked(false)

  try {
    localStorage.setItem(key, muted ? '1' : '0')
  } catch {
    /* Session only */
  }

  apply()
  listeners.forEach((listener) => listener())
}

export function bindMedia() {
  const guard = (event: Event) => {
    if (muted && event.target instanceof HTMLMediaElement) silence(event.target)
  }
  const observer = new MutationObserver((records) => {
    if (!muted) return
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLMediaElement) silence(node)
        else if (node instanceof Element)
          node.querySelectorAll<HTMLMediaElement>('audio,video').forEach(silence)
      }
    }
    for (const media of silenced) {
      if (!media.isConnected) {
        silenced.delete(media)
        media.muted = false
      }
    }
  })

  apply()
  observer.observe(document.body, { childList: true, subtree: true })
  document.addEventListener('play', guard, true)
  document.addEventListener('volumechange', guard, true)

  return () => {
    observer.disconnect()
    document.removeEventListener('play', guard, true)
    document.removeEventListener('volumechange', guard, true)
    restore()
  }
}
