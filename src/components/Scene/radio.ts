import tracks from './classicTracks.json'
import { isMuted, onSoundChange, setBlocked, toggleMute } from './sound'

export const playlist = 'PLYcMfEx1O5bCqQrbSKg396YgjFjIVRl0D'
export type Status = 'loading' | 'starting' | 'playing' | 'paused' | 'blocked' | 'muted' | 'network' | 'unavailable'
type Player = {
  cuePlaylist(ids: string[]): void
  getPlaylist(): string[] | undefined
  setShuffle(enabled: boolean): void
  setLoop(enabled: boolean): void
  playVideoAt(index: number): void
  nextVideo(): void
  playVideo(): void
  pauseVideo(): void
  getPlayerState(): number
  isMuted(): boolean
  mute(): void
  unMute(): void
  destroy(): void
}
type Api = { Player: new (el: HTMLElement, options: object) => Player }
type Host = Window & { YT?: Api, onYouTubeIframeAPIReady?: () => void }
let pending: Promise<Api> | undefined
function youtube() {
  const host = window as Host
  if (host.YT?.Player) return Promise.resolve(host.YT)
  return pending ??= new Promise<Api>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      clearTimeout(timer)
      pending = undefined
      script.remove()
      reject(new Error('YouTube API'))
    }
    const timer = window.setTimeout(fail, 15000)
    host.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer)
      if (host.YT?.Player) resolve(host.YT)
      else fail()
    }
    script.onerror = fail
    script.src = 'https://www.youtube.com/iframe_api'
    document.head.append(script)
  })
}

export function connectRadio(container: HTMLElement, report: (state: Status) => void) {
  let player: Player | undefined
  let destroyed = false, ready = false, selected = false, shuffled = false
  let wantsPlay = !isMuted(), attempted = false, retryUsed = false, blocked = false
  let visible = false, timer = 0, skipped = 0, failed = false, cued = false
  const canPlay = () => visible && !document.hidden && !container.closest('[hidden]') && !destroyed
  function forgetRetry() {
    document.removeEventListener('click', interact, true)
    document.removeEventListener('keydown', interact, true)
  }
  function clearBlock() {
    forgetRetry()
    blocked = false
    setBlocked(false)
  }
  function pause() {
    wantsPlay = false
    retryUsed = true
    clearTimeout(timer)
    clearBlock()
    if (ready) player?.pauseVideo()
    if (!destroyed) report('paused')
  }
  function interact(e: Event) {
    if (!e.isTrusted || !canPlay() || (e.target as Element)?.closest?.('.mute,.radio')) return
    if (e instanceof KeyboardEvent && !['Enter',' '].includes(e.key)) return
    play()
  }
  function denied() {
    if (destroyed || !wantsPlay || player?.getPlayerState() === 1) return
    clearTimeout(timer)
    blocked = true
    setBlocked(true)
    report('blocked')
    if (!retryUsed) {
      document.addEventListener('click', interact, true)
      document.addEventListener('keydown', interact, true)
    }
  }
  function fail(state: 'network' | 'unavailable') {
    if (destroyed) return
    clearTimeout(timer)
    wantsPlay = false
    clearBlock()
    failed = true
    report(state)
  }
  function watch() {
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (player?.getPlayerState() === 1) stateChanged(1)
      else if (attempted && player?.getPlayerState() !== 3) denied()
      else fail('network')
    }, 14000)
  }
  function shuffle() {
    const count = player?.getPlaylist()?.length ?? 0
    if (player && count && !shuffled) {
      player.setLoop(true)
      player.setShuffle(true)
      shuffled = true
    }
    return count
  }
  function start() {
    if (failed || !ready || !cued || !player || !canPlay() || !wantsPlay || blocked || isMuted()) return
    const count = shuffle()
    attempted = true
    report('starting')
    watch()
    player.unMute()
    if (!selected && count) {
      selected = true
      player.playVideoAt(Math.floor(Math.random()*count))
    } else player.playVideo()
  }
  function play() {
    retryUsed = true
    clearBlock()
    wantsPlay = true
    if (isMuted()) toggleMute()
    else start()
  }
  function stateChanged(code: number) {
    if (destroyed || failed || !player) return
    if (code === 5) {
      if (!player.getPlaylist()?.length) return
      cued = true
      clearTimeout(timer)
      shuffle()
      if (!attempted && wantsPlay) start()
      else if (!wantsPlay) { clearTimeout(timer); report(isMuted() ? 'muted' : 'paused') }
    } else if (code === 1) {
      if (!canPlay()) return pause()
      clearTimeout(timer)
      clearBlock()
      skipped = 0
      selected = attempted = wantsPlay = retryUsed = true
      shuffle()
      if (isMuted()) player.mute()
      report(isMuted() || player.isMuted() ? 'muted' : 'playing')
    } else if (code === 2 && !blocked && attempted) {
      clearTimeout(timer)
      wantsPlay = false
      report('paused')
    } else if (code === 0) report('paused')
  }
  const unsubscribe = onSoundChange(() => {
    if (destroyed || failed || !ready || !player) return
    if (isMuted()) {
      player.mute()
      report('muted')
    } else {
      player.unMute()
      if (blocked || !attempted) play()
      else report(player.getPlayerState() === 1 ? 'playing' : 'paused')
    }
  })
  let started = false
  const check = () => {
    if (canPlay() && !started) load()
    if (!canPlay()) {
      if (!failed && ready && attempted && wantsPlay) pause()
    } else if (ready && !attempted && wantsPlay && cued) start()
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > .5
    check()
  }, {threshold:[0,.51,1]})
  observer.observe(container)
  document.addEventListener('visibilitychange', check)
  // Start the external player only once the visible container has been laid out.

  function load() {
    if (started || !canPlay()) return
    started = true
    youtube().then(api => {
    if (destroyed) return
      const mount = document.createElement('div')
      container.replaceChildren(mount)
      watch()
      player = new api.Player(mount, {
        width:'100%',height:'100%',
        // Bootstrap a visible video, then cue the public track IDs. Loading
        // the collection by list ID alone can fail before the queue exists.
        videoId: tracks[0],
        playerVars:{origin:location.origin,playsinline:1,controls:1,autoplay:0},
        events:{
          onReady() {
            if (!player || destroyed) return
            ready = true
            if (isMuted()) player.mute()
            player.cuePlaylist([...tracks])
          },
          onStateChange: ({data}:{data:number}) => stateChanged(data),
          onAutoplayBlocked: denied,
          onError({data}: {data:number}) {
            if (destroyed || failed) return
            const count = player?.getPlaylist()?.length ?? 0
            if (player && wantsPlay && canPlay() && [100,101,150].includes(data) &&
                skipped < Math.min(3,count-1)) {
              skipped++
              watch()
              player.nextVideo()
            } else fail('unavailable')
          },
        },
      })
    }).catch(() => fail('network'))
  }
  return {play,pause,check,dispose() {
    destroyed = true
    clearTimeout(timer)
    observer.disconnect()
    document.removeEventListener('visibilitychange', check)
    unsubscribe()
    clearBlock()
    player?.destroy()
  }}
}
