export const guestbookPalette = [
  '#f2ddb8',
  '#eeb1a4',
  '#f1bf82',
  '#e9d58c',
  '#b9d3aa',
  '#9ed4cf',
  '#a9c8e8',
  '#d7bce8',
] as const

export function isGuestbookColor(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < guestbookPalette.length
  )
}

export function guestbookNameColor(value: unknown) {
  return guestbookPalette[isGuestbookColor(value) ? value : 0]
}
