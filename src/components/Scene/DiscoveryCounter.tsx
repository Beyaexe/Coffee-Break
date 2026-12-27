import { storyCategories } from './littleThingsContent'
import type { Discoveries } from './storyDiscovery'
import type { Locale } from './profile'
import './discoveries.css'

const labels = {
  'pt-BR': { title: 'Little Things About Me', found: (count: number) => `Você descobriu ${count} de 4 etapas ocultas.`, names: ['Anime', 'Games', 'Cinema'], reward: 'Reward', open: 'Abrir recompensa', minimize: 'Minimizar descobertas', expand: 'Expandir descobertas' },
  'es-419': { title: 'Pequeñas cosas sobre mí', found: (count: number) => `Descubriste ${count} de 4 etapas ocultas.`, names: ['Anime', 'Juegos', 'Cine'], reward: 'Recompensa', open: 'Abrir recompensa', minimize: 'Minimizar descubrimientos', expand: 'Expandir descubrimientos' },
  en: { title: 'Little Things About Me', found: (count: number) => `You’ve discovered ${count} of 4 hidden discoveries.`, names: ['Anime', 'Games', 'Cinema'], reward: 'Reward', open: 'Open reward', minimize: 'Minimize discoveries', expand: 'Expand discoveries' },
  ja: { title: 'Little Things About Me', found: (count: number) => `4つのうち${count}つを発見しました。`, names: ['アニメ', 'ゲーム', '映画'], reward: 'Reward', open: '特典を開く', minimize: '発見一覧を折りたたむ', expand: '発見一覧を開く' },
}

function Icon({ kind }: { kind: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'Anime' ? <path d="M5 21V4c5-4 9 3 14 0v12c-5 3-9-4-14 0" />
      : kind === 'Gaming' ? <><path d="M8 8h8c2 0 3 1 4 4l1 4c.5 2-2 3-3 1l-3-3H9l-3 3c-2 2-4 1-3-1l1-4c1-3 2-4 4-4Z"/><path d="M7 12h4m-2-2v4m6-2h.1m3 1h.1"/></>
      : kind === 'Cinema' ? <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M9 5l3 5m5-5 3 5m-9 3 4 2-4 2Z"/></>
      : kind === 'Reward' ? <><rect x="4" y="10" width="16" height="11" rx="1"/><rect x="3" y="7" width="18" height="4" rx="1"/><path d="M12 7v14m0-14C9 0 3 3 7 6c1 1 3 1 5 1Zm0 0c3-7 9-4 5-1-1 1-3 1-5 1Z"/></>
      : kind === 'Spark' ? <><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Zm7-2v4m-2-2h4"/></>
      : <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>}
  </svg>
}

export default function DiscoveryCounter({ progress, locale, onReward, onToggle }: { progress: Discoveries; locale: Locale; onReward: () => void; onToggle: () => void }) {
  const t = labels[locale]
  const count = progress.found.length + Number(progress.reward)
  return <aside className="discovery-counter" data-minimized={progress.minimized} aria-label={t.title}>
    <div className="discovery-head">
      <Icon kind="Spark" />
      <div><strong>{t.title}</strong>{!progress.minimized && <p role="status">{t.found(count)}</p>}</div>
      <b aria-label={`${count}/4`}>{count}/4</b>
      <button className="discovery-toggle" type="button" onClick={onToggle} aria-expanded={!progress.minimized} aria-label={progress.minimized ? t.expand : t.minimize}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <path d="M5 10h10" />
          {progress.minimized && <path d="M10 5v10" />}
        </svg>
      </button>
    </div>
    {!progress.minimized && <>
    <div className="discovery-track" role="progressbar" aria-label={t.title} aria-valuenow={count} aria-valuemin={0} aria-valuemax={4}>
      {[0, 1, 2, 3].map((step) => <span key={step} data-done={step < count} />)}
    </div>
    <div className="discovery-steps">
      {storyCategories.map((name, i) => {
        const found = progress.found.includes(name)
        return <span key={name} className="discovery-step" data-found={found}><Icon kind={found ? name : 'Lock'} /><small>{found ? t.names[i] : '???'}</small></span>
      })}
      {progress.reward ? <button className="discovery-step reward-step" data-found="true" onClick={onReward} aria-label={t.open}><Icon kind="Reward"/><small>{t.reward}</small></button>
        : <span className="discovery-step reward-step"><Icon kind="Reward"/><small>{t.reward}</small></span>}
    </div>
    </>}
  </aside>
}
