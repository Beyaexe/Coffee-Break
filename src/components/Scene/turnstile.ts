import type { Locale } from './profile'

// Turnstile usa códigos próprios para as variantes regionais.
export function widgetLanguage(locale: Locale) {
  if (locale === 'es-419') return 'es'
  if (locale === 'pt-BR') return 'pt-br'
  return locale
}

type Options = {
  sitekey: string
  language: string
  action: string
  theme: 'dark'
  size: 'normal' | 'compact'
  'response-field': false
  appearance: 'interaction-only'
  callback: (token: string) => void
  'error-callback': (code: string | number) => void
  'expired-callback': () => void
  'timeout-callback': () => void
}

export type Turnstile = {
  render: (container: HTMLElement, options: Options) => string
  reset: (widget: string) => void
  remove: (widget: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

let loading: Promise<Turnstile> | undefined

export function loadTurnstile(): Promise<Turnstile> {
  if (loading) return loading

  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    let settled = false
    const timeout = window.setTimeout(fail, 15000)

    function fail() {
      if (settled) return

      settled = true
      window.clearTimeout(timeout)
      script.remove()
      loading = undefined
      reject(new Error('turnstile unavailable'))
    }

    function ready() {
      const api = window.turnstile

      if (!api) return fail()
      if (settled) return

      settled = true
      window.clearTimeout(timeout)
      resolve(api)
    }

    if (window.turnstile) ready()
    else {
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.onload = ready
      script.onerror = fail
      document.head.appendChild(script)
    }
  })

  return loading
}
