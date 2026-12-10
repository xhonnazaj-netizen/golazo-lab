// Tiny local preview server for dist/ (no extra packages). Usage: npm run ver
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist')
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain' }
const PUERTO = Number(process.env.PORT) || 8080
http.createServer((req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (ruta.endsWith('/')) ruta += 'index.html'
  const archivo = path.join(DIST, path.normalize(ruta))
  if (!archivo.startsWith(DIST) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
    return res.end(fs.existsSync(path.join(DIST, '404.html')) ? fs.readFileSync(path.join(DIST, '404.html')) : 'No encontrado')
  }
  res.writeHead(200, { 'content-type': TIPOS[path.extname(archivo)] || 'application/octet-stream' })
  fs.createReadStream(archivo).pipe(res)
}).listen(PUERTO, () => console.log(`Abre http://localhost:${PUERTO}/ (Ctrl+C para salir)`))
