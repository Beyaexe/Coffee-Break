import type { Locale } from './profile'
import type { usePeriod } from './usePeriod'

const labels = {
  'pt-BR': [
    'Dia',
    'Noite',
    'Voltar ao horário automático',
    'Alternar para o dia',
    'Alternar para a noite',
  ],
  'es-419': [
    'Día',
    'Noche',
    'Volver al horario automático',
    'Cambiar al día',
    'Cambiar a la noche',
  ],
  en: ['Day', 'Night', 'Return to automatic time', 'Switch to day', 'Switch to night'],
  ja: ['昼', '夜', '自動設定に戻す', '昼に切り替える', '夜に切り替える'],
}

type Props = ReturnType<typeof usePeriod> & { locale: Locale }

export default function Period({ locale, night, inverted, toggle }: Props) {
  const t = labels[locale]
  const label = t[night ? 1 : 0] + ' · ' + t[inverted ? 2 : night ? 3 : 4]

  return (
    <button
      type="button"
      className="period"
      aria-pressed={inverted}
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {night ? (
          <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
          </>
        )}
        {!inverted && <circle cx="20.5" cy="21" r="1" fill="currentColor" />}
      </svg>
    </button>
  )
}
