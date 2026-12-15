// Genera versiones WebP del personaje para la web, sin tocar los PNG originales.
// Uso: npm run optimize:personaje
//
// Las 5 salen con exactamente el mismo ancho y alto (necesario para apilarlas sin
// saltos). Los originales miden 1672x941, salvo izquierda.png (1671x941): se usa
// fit "cover", que escala sin deformar y recorta menos de 1 px donde haga falta.
import { mkdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC_DIR = path.join(ROOT, 'public/assets/personaje')
const OUT_DIR = path.join(SRC_DIR, 'web')
const NAMES = ['centro', 'izquierda', 'derecha', 'arriba', 'abajo']
const MAX_WIDTH = 1400
const QUALITY = 82

// Tamaño común: ancho máximo 1400 y el alto según la proporción de centro.png.
const ref = await sharp(path.join(SRC_DIR, 'centro.png')).metadata()
const width = Math.min(MAX_WIDTH, ref.width)
const height = Math.round((ref.height * width) / ref.width)

await mkdir(OUT_DIR, { recursive: true })

const rows = []
for (const name of NAMES) {
  const src = path.join(SRC_DIR, `${name}.png`)
  const out = path.join(OUT_DIR, `${name}.webp`)
  const info = await sharp(src)
    .resize({ width, height, fit: 'cover', position: 'centre' })
    .webp({ quality: QUALITY })
    .toFile(out)
  const [srcSize, outSize] = await Promise.all([stat(src), stat(out)])
  rows.push({
    archivo: `web/${name}.webp`,
    tamaño: `${info.width}x${info.height}`,
    'PNG (KB)': Math.round(srcSize.size / 1024),
    'WebP (KB)': Math.round(outSize.size / 1024),
    ahorro: `${Math.round((1 - outSize.size / srcSize.size) * 100)} %`,
  })
}

console.table(rows)
const sizes = new Set(rows.map((r) => r.tamaño))
if (sizes.size !== 1) {
  console.error('Error: los WebP no quedaron todos del mismo tamaño:', [...sizes])
  process.exit(1)
}
console.log(`OK: las ${rows.length} imágenes miden ${[...sizes][0]}.`)
