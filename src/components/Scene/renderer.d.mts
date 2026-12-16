export interface Cafe {
  go(name: string | null): void
  overview(): void
  economy(value: boolean): void
}
export function mountCafe(
  canvas: HTMLCanvasElement,
  status: (message: string) => void,
  select: (name: string | null) => void,
  signal: AbortSignal,
): Promise<Cafe>
