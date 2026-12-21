let climate: 'rain-window' | 'wind' | undefined

export function visitClimate() {
  if (climate) return climate

  const requested = new URLSearchParams(location.search).get('clima')

  if (requested === 'chuva') return (climate = 'rain-window')
  if (requested === 'vento') return (climate = 'wind')

  return (climate = Math.random() < 0.3 ? 'rain-window' : 'wind')
}
