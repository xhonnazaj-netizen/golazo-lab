// Creates data/negocios/<slug>.json from the template.
// Usage: npm run nuevo -- "Cabañas El Peumo" alojamiento
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { slugificar, CATEGORIAS } from './lib/validar.mjs'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const [nombre, categoria = 'comercio'] = process.argv.slice(2)
if (!nombre) {
  console.error('Uso: npm run nuevo -- "Nombre del negocio" categoria')
  console.error('Categorías: ' + Object.keys(CATEGORIAS).join(', '))
  process.exit(1)
}
if (!CATEGORIAS[categoria]) {
  console.error(`Categoría "${categoria}" no existe. Usa una de: ${Object.keys(CATEGORIAS).join(', ')}`)
  process.exit(1)
}
const slug = slugificar(nombre)
const destino = path.join(DIR, 'data', 'negocios', slug + '.json')
if (fs.existsSync(destino)) {
  console.error(`Ya existe ${path.relative(DIR, destino)}. Edítalo en vez de crearlo de nuevo.`)
  process.exit(1)
}
const base = JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'negocios', '_plantilla.json'), 'utf8'))
const hoy = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
Object.assign(base, { nombre, slug, categoria, actualizado: hoy })
if (categoria === 'alojamiento') {
  base.reserva = { minNoches: 1, nota: '' }
  base.secciones = [{ titulo: 'Cabañas', items: [{ nombre: 'Cabaña 4 personas', precio: 45000, unidad: 'noche', capacidad: 4, detalle: '' }] }]
}
if (categoria === 'comida' || categoria === 'comercio') base.pedido = { despacho: '' }
fs.writeFileSync(destino, JSON.stringify(base, null, 2) + '\n')
fs.mkdirSync(path.join(DIR, 'data', 'fotos', slug), { recursive: true })
console.log(`Creado: ${path.relative(DIR, destino)}`)
console.log(`Fotos:  pon las fotos en data/fotos/${slug}/ y escribe sus nombres en "fotos"`)
console.log('Luego:  npm run build  y  npm run ver')
