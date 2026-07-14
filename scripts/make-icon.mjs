/**
 * Genera resources/icon.png (512×512): cubo isométrico terracota sobre fondo
 * oscuro redondeado — el logo de vibeCAD. Sin dependencias: escribe el PNG a
 * mano (zlib + CRC32 de Node). Ejecutar: node scripts/make-icon.mjs
 */
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'

const SIZE = 512
const BG = [38, 38, 36] // #262624
const TOP = [232, 154, 125] // cara superior, terracota claro
const LEFT = [217, 119, 87] // #d97757, acento de la app
const RIGHT = [184, 92, 62] // cara derecha, terracota oscuro
const CORNER_RADIUS = 96

const cx = SIZE / 2
const cy = SIZE / 2
const R = 170
const s3 = Math.sqrt(3) / 2

// Vértices del hexágono del cubo isométrico (y hacia abajo)
const vTop = [cx, cy - R]
const vUR = [cx + s3 * R, cy - R / 2]
const vLR = [cx + s3 * R, cy + R / 2]
const vBot = [cx, cy + R]
const vLL = [cx - s3 * R, cy + R / 2]
const vUL = [cx - s3 * R, cy - R / 2]
const vC = [cx, cy]

const faces = [
  { quad: [vTop, vUR, vC, vUL], color: TOP },
  { quad: [vUL, vC, vBot, vLL], color: LEFT },
  { quad: [vC, vUR, vLR, vBot], color: RIGHT }
]

function inConvexQuad([px, py], quad) {
  let sign = 0
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = quad[i]
    const [bx, by] = quad[(i + 1) % 4]
    const cross = (bx - ax) * (py - ay) - (by - ay) * (px - ax)
    if (cross !== 0) {
      const s = Math.sign(cross)
      if (sign === 0) sign = s
      else if (s !== sign) return false
    }
  }
  return true
}

function inRoundedSquare(x, y) {
  const r = CORNER_RADIUS
  const dx = Math.max(r - x, x - (SIZE - 1 - r), 0)
  const dy = Math.max(r - y, y - (SIZE - 1 - r), 0)
  return dx * dx + dy * dy <= r * r
}

// Raster RGBA con byte de filtro 0 por scanline
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0
  for (let x = 0; x < SIZE; x++) {
    let rgba = [0, 0, 0, 0]
    if (inRoundedSquare(x, y)) {
      rgba = [...BG, 255]
      for (const { quad, color } of faces) {
        if (inConvexQuad([x + 0.5, y + 0.5], quad)) {
          rgba = [...color, 255]
          break
        }
      }
    }
    raw.set(rgba, y * (SIZE * 4 + 1) + 1 + x * 4)
  }
}

/* ---- Codificación PNG ---- */

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buf) {
  let c = 0xffffffff
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, 'ascii')
  data.copy(out, 8)
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length)
  return out
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0)
ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 6 // color type RGBA

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
])

mkdirSync(new URL('../resources', import.meta.url), { recursive: true })
writeFileSync(new URL('../resources/icon.png', import.meta.url), png)
console.log(`resources/icon.png generado (${png.length} bytes)`)
