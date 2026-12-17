export type Phase = 'starting' | 'downloading' | 'loading' | 'lighting'
export interface WindowProfile {
  sky: [number, number, number]
  clearSky: [number, number, number]
  beam: [number, number, number]
  diffuse: number
  clearDiffuse: number
  power: number
  seconds: number
  floor: number
  peak: number
}
export interface Cafe {
  changeLightProfile(profile: WindowProfile): void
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
