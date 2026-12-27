import { useEffect, useRef, useState, type FormEvent } from 'react'
import { rewardRequestLimit, validRewardEmail } from '../../../shared/reward'
import { GuestbookError, turnstileSiteKey } from './guestbookApi'
import { loadTurnstile, widgetLanguage } from './turnstile'
import { redeemReward, synchronizeReward } from './rewardApi'
import type { Discoveries } from './storyDiscovery'
import Panel from './Panel'
import type { Locale } from './profile'
import { feedbackProps, holdFormFocus } from './formFeedback'
import './discoveries.css'

const rewardCopy = {
  'pt-BR': { title: 'Um brinde da casa', eyebrow: 'COFFEE BREAK · RECOMPENSA ESPECIAL', completed: '4/4 descobertas concluídas', quote: 'A curiosidade merece um pequeno retorno.', body: 'Você descobriu todas as histórias escondidas. Agora é a sua vez. Se quiser, me pergunte algo, compartilhe uma ideia ou faça um pequeno pedido. Vou ver o que posso fazer.', email: 'Seu e-mail', request: 'Seu pedido', placeholder: 'O que você tem em mente?', redeem: 'Resgatar seu brinde', footer: 'Um pedido. Sem prazo de validade. Sem promessas, apenas possibilidades.', checking: 'Verificando sua descoberta…', verification: 'Verificando o envio…', privacy: 'Seu e-mail e pedido serão enviados em privado ao responsável pelo Coffee Break.', sending: 'Enviando…', retry: 'Tentar novamente', failure: 'Não foi possível enviar agora. Tente novamente em instantes.', limit: 'O limite de pedidos foi atingido. Tente mais tarde.', received: 'Seu pedido foi recebido!', thanks: 'Obrigado por explorar a cafeteria. Seu brinde já está resgatado.' },
  'es-419': { title: 'Un regalo de la casa', eyebrow: 'COFFEE BREAK · RECOMPENSA ESPECIAL', completed: '4/4 descubrimientos completados', quote: 'La curiosidad merece algo a cambio.', body: 'Descubriste todas las historias ocultas. Ahora te toca a ti. Si quieres, hazme una pregunta, comparte una idea o pídeme un pequeño favor. Veré qué puedo hacer.', email: 'Tu correo electrónico', request: 'Tu solicitud', placeholder: '¿Qué tienes en mente?', redeem: 'Canjear mi regalo', footer: 'Una solicitud. Sin fecha de vencimiento. Sin promesas, solo posibilidades.', checking: 'Verificando tu progreso…', verification: 'Verificando el envío…', privacy: 'Tu correo y tu solicitud se enviarán en privado a la persona responsable de Coffee Break.', sending: 'Enviando…', retry: 'Reintentar', failure: 'No se pudo enviar tu solicitud. Inténtalo de nuevo en unos momentos.', limit: 'Se alcanzó el límite de solicitudes. Inténtalo más tarde.', received: '¡Recibí tu solicitud!', thanks: 'Gracias por explorar la cafetería. Ya canjeaste tu regalo.' },
  en: { title: 'A Favor from the House', eyebrow: 'COFFEE BREAK · SPECIAL REWARD', completed: '4/4 discoveries completed', quote: 'Curiosity deserves a little something in return.', body: 'You’ve discovered all the hidden stories. Now it’s your turn. If you want, ask me something, share an idea, or make a little request. I’ll see what I can do.', email: 'Your email', request: 'Your request', placeholder: 'What’s on your mind?', redeem: 'Redeem your favor', footer: 'One request. No expiration. No promises, just possibilities.', checking: 'Checking your discoveries…', verification: 'Verifying the submission…', privacy: 'Your email and request will be sent privately to the owner of Coffee Break.', sending: 'Sending…', retry: 'Try again', failure: 'Could not send right now. Please try again shortly.', limit: 'The request limit has been reached. Try again later.', received: 'Your request was received!', thanks: 'Thank you for exploring the café. Your reward has been redeemed.' },
  ja: { title: 'お店からの小さな贈り物', eyebrow: 'COFFEE BREAK · 特別な特典', completed: '4/4の発見を完了しました', quote: '好奇心には、小さなお返しを。', body: '隠された物語をすべて見つけました。今度はあなたの番です。質問やアイデア、小さなお願いがあれば聞かせてください。何ができるか考えてみます。', email: 'メールアドレス', request: 'お願い', placeholder: '何を考えていますか？', redeem: '特典を受け取る', footer: 'お願いは一つ。期限なし。約束ではなく、可能性を。', checking: '発見を確認しています…', verification: '送信を確認しています…', privacy: 'メールアドレスとお願いはカフェのオーナーに非公開で送信されます。', sending: '送信中…', retry: '再試行', failure: '送信できませんでした。しばらくしてから再試行してください。', limit: '受付上限に達しました。時間をおいて再試行してください。', received: 'お願いを受け付けました！', thanks: 'カフェを探索してくれてありがとうございます。特典は受け取り済みです。' },
}

export default function Reward({ locale, change, close, progress, onRedeemed }: {
  locale: Locale
  change: (locale: Locale) => void
  close: () => void
  progress: Discoveries
  onRedeemed: () => void
}) {
  const t = rewardCopy[locale]
  const hints = {
    'pt-BR': { email: 'Informe um e-mail válido, como nome@dominio.com.', request: 'Escreva seu pedido, sem deixar apenas espaços.' },
    'es-419': { email: 'Escribe un correo válido, por ejemplo, nombre@dominio.com.', request: 'Escribe tu solicitud. Evita dejar solo espacios.' },
    en: { email: 'Enter a valid email, such as name@example.com.', request: 'Write a request using more than just spaces.' },
    ja: { email: '有効なメールアドレスを入力してください（例：name@example.com）。', request: '空白以外の文字でお願いを書いてください。' },
  }[locale]
  const [emailBlurred, setEmailBlurred] = useState(false)
  const [requestBlurred, setRequestBlurred] = useState(false)
  const { browserId, found, redeemed } = progress
  const [email, setEmail] = useState('')
  const [body, setBody] = useState('')
  const [validEmail, setValidEmail] = useState(false)
  const [eligible, setEligible] = useState(false)
  const [token, setToken] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [verificationError, setVerificationError] = useState(false)
  const [failure, setFailure] = useState<'failure' | 'limit'>()
  const [focusResult, setFocusResult] = useState(false)
  const [sending, setSending] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const pending = useRef<AbortController | null>(null)
  const emailValid = validEmail && validRewardEmail(email.trim())
  const bodyValid = Boolean(body.trim())
  const emailError = !emailValid && (emailBlurred || email.length > 0)
  const requestError = !bodyValid && (requestBlurred || body.length > 0)

  useEffect(() => {
    if (redeemed) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort('timeout'), 15000)
    void synchronizeReward(browserId, found, controller.signal).then((status) => {
      if (controller.signal.aborted) return
      if (status.redeemed) onRedeemed()
      else if (status.eligible) setEligible(true)
      else setFailure('failure')
    }).catch(() => {
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') setFailure('failure')
    }).finally(() => window.clearTimeout(timer))
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [browserId, found, redeemed, onRedeemed, attempt])

  useEffect(() => {
    if (!eligible || redeemed || !host.current) return
    setToken('')
    const element = host.current
    let active = true
    let remove: (() => void) | undefined
    const failed = () => { if (active) { setToken(''); setVerificationError(true) } }
    const timer = window.setTimeout(failed, 30000)
    void loadTurnstile().then((api) => {
      if (!active) return
      const id = api.render(element, {
        sitekey: turnstileSiteKey,
        language: widgetLanguage(locale),
        action: 'reward_submit',
        theme: 'dark',
        size: element.clientWidth >= 302 ? 'normal' : 'compact',
        appearance: 'interaction-only',
        'response-field': false,
        callback(value) {
          if (active) { window.clearTimeout(timer); setToken(value); setVerificationError(false) }
        },
        'error-callback': failed,
        'expired-callback': () => { if (active) setToken('') },
        'timeout-callback': failed,
      })
      remove = () => api.remove(id)
    }).catch(failed)
    return () => { active = false; window.clearTimeout(timer); remove?.() }
  }, [locale, eligible, redeemed, attempt])

  useEffect(() => () => pending.current?.abort(), [])

  function retry() {
    setToken('')
    setVerificationError(false)
    setFailure(undefined)
    setAttempt((value) => value + 1)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || redeemed || !eligible || !emailValid || !bodyValid || !token) return
    const controller = new AbortController()
    pending.current = controller
    const ownsFocus = holdFormFocus(event.currentTarget)
    setSending(true)
    setFocusResult(false)
    setFailure(undefined)
    const timeout = window.setTimeout(() => controller.abort('timeout'), 15000)
    try {
      await redeemReward(browserId, email.trim(), body.trim(), token, controller.signal)
      if (!controller.signal.aborted) {
        setFocusResult(ownsFocus())
        onRedeemed()
      }
    } catch (error) {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return
      setFocusResult(ownsFocus())
      retry()
      setFailure(error instanceof GuestbookError && error.status === 429 ? 'limit' : 'failure')
    } finally {
      window.clearTimeout(timeout)
      pending.current = null
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') setSending(false)
    }
  }
  return <Panel page="Reward" title={t.title} locale={locale} change={change} close={close}>
    <article className="reward-content">
      <div className="reward-seal" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 17h26v7H11zM14 24h20v15H14zM24 17v22m0-22c-3-12-14-9-10-3 2 3 5 3 10 3Zm0 0c3-12 14-9 10-3-2 3-5 3-10 3ZM8 7l3 4m29-4-3 4M24 3v4"/></svg></div>
      <div className="reward-eyebrow">{t.eyebrow}</div>
      <div className="reward-completed"><span aria-hidden="true">✓</span> {t.completed}</div>
      <p className="reward-quote">{t.quote}</p>
      <p>{t.body}</p>
      {redeemed ? (
        <div className="reward-received" {...feedbackProps(focusResult, 'status', 'reward-confirmation')}>
          <h2 id="reward-confirmation">{t.received}</h2><p>{t.thanks}</p>
        </div>
      ) : (
        <form className="reward-form" tabIndex={-1} aria-label={sending ? t.sending : t.title} onSubmit={submit}>
          <label>{t.email}<input type="email" autoComplete="email" required maxLength={254}
            aria-invalid={emailError} aria-describedby={emailError ? 'reward-email-error' : undefined}
            onBlur={() => setEmailBlurred(true)} value={email} disabled={sending}
            onChange={(event) => { setEmail(event.target.value); setValidEmail(event.target.validity.valid) }}
            placeholder={locale === 'es-419' ? 'nombre@ejemplo.com' : 'you@example.com'} /></label>
          <small id="reward-email-error" role="status" className="reward-error">{emailError && hints.email}</small>
          <label>{t.request}<textarea required rows={4} maxLength={rewardRequestLimit} value={body}
            aria-invalid={requestError} aria-describedby={requestError ? 'reward-request-error' : undefined}
            onBlur={() => setRequestBlurred(true)}
            disabled={sending} onChange={(event) => setBody(event.target.value)} placeholder={t.placeholder} /></label>
          <small id="reward-request-error" role="status" className="reward-error">{requestError && hints.request}</small>
          <small className="reward-privacy">{t.privacy}</small>
          {eligible && <div className="reward-verification" ref={host} />}
          {!failure && !verificationError && !sending && (!eligible || !token) && (
            <p className="reward-preview" role="status">{eligible ? t.verification : t.checking}</p>
          )}
          {(failure || verificationError) && <div className="reward-error"
            {...feedbackProps(focusResult, 'alert', 'reward-send-error')}>
            <p id="reward-send-error">{t[failure ?? 'failure']}</p>
            <button type="button" onClick={(event) => {
              event.currentTarget.form?.querySelector<HTMLInputElement>('input[type=email]')?.focus()
              setFocusResult(false)
              retry()
            }} disabled={sending}>{t.retry}</button>
          </div>}
          <button className="reward-redeem" type="submit" disabled={sending || !eligible || !token || !emailValid || !bodyValid}>
            {sending ? t.sending : t.redeem} <span aria-hidden="true">↗</span>
          </button>
        </form>
      )}
      <p className="reward-footer">{t.footer}</p>
    </article>
  </Panel>
}
