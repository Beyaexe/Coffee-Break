import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'

// Run with node scripts/pack-light-maps.mjs after updating the source maps.
for (const [name, size] of [['orbitDepth', 96 * 120 * 73], ['orbitalShadows', 160 * 160 * 96]]) {
  const url = new URL('../src/components/Scene/' + name, import.meta.url)
  const source = JSON.parse(readFileSync(new URL(url.href + '.json'), 'utf8'))
  const raw = Buffer.from(source, 'base64')
  if (raw.length !== size || raw.toString('base64') !== source) throw Error('Invalid ' + name)
  const packed = gzipSync(raw, { level: 9 })
  if (!gunzipSync(packed).equals(raw)) throw Error('Invalid gzip for ' + name)
  writeFileSync(new URL(url.href + '.gzip.bin'), packed)
  console.log(name, raw.length, packed.length)
}
