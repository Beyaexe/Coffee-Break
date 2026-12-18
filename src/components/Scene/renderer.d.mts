export type Phase = 'starting' | 'downloading' | 'loading' | 'lighting'
export interface Cafe {
  setHour(hour: number): void
  go(name: string | null): void
  markAbout(): void
  overview(): void
  economy(value: boolean): void
}
export function mountCafe(
  canvas: HTMLCanvasElement,
  status: (message: Phase) => void,
  select: (name: string | null) => void,
  signal: AbortSignal,
): Promise<Cafe>
