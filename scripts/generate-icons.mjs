// Gera os ícones PNG do PWA sem dependências externas (zlib + CRC32 nativos).
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const pubDir = resolve(__dirname, '..', 'public')
const iconDir = resolve(pubDir, 'icons')
mkdirSync(iconDir, { recursive: true })

const crcTable = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

function png(width, height, pixelFn) {
  const raw = Buffer.alloc(height * (1 + width * 4))
  let o = 0
  for (let y = 0; y < height; y++) {
    raw[o++] = 0
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y)
      raw[o++] = r
      raw[o++] = g
      raw[o++] = b
      raw[o++] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// Bitmap 7x7 da letra M
const M = ['1000001', '1100011', '1010101', '1001001', '1000001', '1000001', '1000001']

function makeIcon(size) {
  const cell = Math.floor((size * 0.5) / 7)
  const gw = cell * 7
  const gx = Math.floor((size - gw) / 2)
  const gy = Math.floor((size - gw) / 2)
  return (x, y) => {
    // Fundo: gradiente verde-escuro (#065f46 -> #022c22)
    const t = y / size
    const r = Math.round(6 + (2 - 6) * t)
    const g = Math.round(95 + (44 - 95) * t)
    const b = Math.round(70 + (34 - 70) * t)
    if (x >= gx && x < gx + gw && y >= gy && y < gy + gw) {
      const mx = Math.floor((x - gx) / cell)
      const my = Math.floor((y - gy) / cell)
      if (M[my][mx] === '1') return [255, 255, 255, 255]
    }
    return [r, g, b, 255]
  }
}

writeFileSync(resolve(iconDir, 'icon-192.png'), png(192, 192, makeIcon(192)))
writeFileSync(resolve(iconDir, 'icon-512.png'), png(512, 512, makeIcon(512)))
writeFileSync(resolve(pubDir, 'favicon.png'), png(192, 192, makeIcon(192)))
console.log('Ícones gerados em public/icons e public/favicon.png')
