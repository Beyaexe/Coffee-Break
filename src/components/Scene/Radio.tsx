import { useEffect, useRef, useState } from 'react'
import type { Cafe } from './renderer.mjs'
import type { Locale } from './profile'
import { connectRadio, playlist, type Status } from './radio'
import './radio.css'

const labels = {
  'pt-BR': {loading:'Iniciando a rádio…',starting:'Iniciando…',playing:'Tocando',paused:'Pausado',blocked:'Toque para ouvir',muted:'Sem som',network:'Sem resposta',unavailable:'YouTube indisponível',close:'Fechar e pausar',play:'Ouvir',pause:'Pausar',retry:'Repetir'},
  en: {loading:'Starting radio…',starting:'Starting…',playing:'Playing',paused:'Paused',blocked:'Tap to listen',muted:'Muted',network:'No response',unavailable:'Media unavailable',close:'Close and pause',play:'Play',pause:'Pause',retry:'Retry'},
  ja: {loading:'ラジオを起動中…',starting:'準備中…',playing:'再生中',paused:'一時停止中',blocked:'タップで再生',muted:'消音中',network:'応答なし',unavailable:'再生できません',close:'閉じて一時停止',play:'再生',pause:'一時停止',retry:'再試行'},
}

export default function Radio({locale, hidden, autoOpen, cafe}: {locale:Locale,hidden:boolean,autoOpen:boolean,cafe:Cafe}) {
  const [open,setOpen] = useState(autoOpen)
  const [attempt,retry] = useState(0)
  const [status,setStatus] = useState<Status>('loading')
  const mount = useRef<HTMLDivElement>(null)
  const api = useRef<ReturnType<typeof connectRadio> | null>(null)
  const t = labels[locale]
  const error = status==='network'||status==='unavailable'
  useEffect(() => {
    cafe.radioActive(open && !error)
    if (error || !open || !mount.current) return
    const controller = connectRadio(mount.current,setStatus)
    api.current = controller
    return () => { controller.dispose(); api.current = null }
  },[open,attempt,error,cafe])
  useEffect(() => { api.current?.check() },[hidden])
  if (!open) return <button hidden={hidden} className="radio-launch" onClick={()=>{setStatus('loading');setOpen(true)}}>♫ Classic Radio</button>
  return <aside hidden={hidden} className="radio" aria-label="Classic Radio">
    <div><strong>Classic Radio</strong><button aria-label={t.close} onClick={()=>setOpen(false)}>×</button></div>
    {!error && <div className="radio-frame" ref={mount} />}
    <footer>
      <span role="status">{t[status]}</span>
      {error ? <button onClick={()=>{setStatus('loading');retry(n=>n+1)}}>{t.retry}</button>
        : <button disabled={status==='loading'} onClick={()=>status==='playing'||status==='starting'?api.current?.pause():api.current?.play()}>
          {status==='playing'||status==='starting'?t.pause:t.play}</button>}
      <a href={'https://music.youtube.com/playlist?list='+playlist} target="_blank" rel="noreferrer">YT Music ↗</a>
    </footer>
  </aside>
}
