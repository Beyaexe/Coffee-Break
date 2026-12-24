const isNight = (hour) => hour < 6 || hour >= 18

function horizonStrength(hour) {
  const phase = ((hour + 18) % 12) / 12
  const t = Math.min(1, Math.sin(Math.PI * phase) / 0.24)
  return t * t * (3 - 2 * t)
}

export function needsLightingCapture(previous, hour, immediate = false) {
  if (immediate || previous === undefined || isNight(previous) !== isNight(hour)) return true

  const seconds = Math.abs(((hour - previous + 36) % 24) - 12) * 3600
  const before = horizonStrength(previous), after = horizonStrength(hour)
  // Bound both intensity drift near the horizon and angular drift elsewhere.
  const maxSeconds = Math.min(before, after) < 1 ? 30 : 90

  // Tolerance avoids missing an exact deadline due to floating-point rounding.
  return seconds + 1e-6 >= maxSeconds || Math.abs(after - before) >= 0.012
}
