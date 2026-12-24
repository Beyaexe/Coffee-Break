import { storyCategories, type Category } from './littleThingsContent'

export type Discoveries = { found: Category[]; reward: boolean; minimized: boolean; browserId: string; redeemed: boolean }
const key = 'coffee-break.little-things.v1'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function initialDiscoveries(): Discoveries {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    const found = storyCategories.filter((name) => Array.isArray(saved?.found) && saved.found.includes(name))
    const browserId = typeof saved?.browserId === 'string' && uuid.test(saved.browserId) ? saved.browserId : crypto.randomUUID()
    const reward = found.length === storyCategories.length && saved?.reward === true
    return { found, reward, minimized: saved?.minimized === true, browserId, redeemed: reward && saved?.redeemed === true }
  } catch {
    return { found: [], reward: false, minimized: false, browserId: crypto.randomUUID(), redeemed: false }
  }
}

export function storeDiscoveries(progress: Discoveries) {
  try {
    const saved = initialDiscoveries()
    const current = saved.browserId === progress.browserId ? saved : progress
    const found = storyCategories.filter((name) => current.found.includes(name) || progress.found.includes(name))
    localStorage.setItem(key, JSON.stringify({ ...progress, found, reward: current.reward || progress.reward, redeemed: current.redeemed || progress.redeemed }))
  } catch {
    /* Keep discoveries in memory when storage is unavailable. */
  }
}
