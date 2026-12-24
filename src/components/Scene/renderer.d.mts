export type Phase = 'starting' | 'downloading' | 'loading' | 'lighting'

export interface Cafe {
  setHour(hour: number, immediate?: boolean): void
  go(name: string | null): void
  markAbout(): void
  overview(): void
  radioActive(value: boolean): void
  rainModal(open: boolean): void
  economy(value: boolean): void
}

export function mountCafe(
  canvas: HTMLCanvasElement,
  status: (message: Phase) => void,
  select: (name: string | null) => void,
  signal: AbortSignal,
  reduced?: boolean,
  onRenderError?: (error: unknown) => void,
): Promise<Cafe>
