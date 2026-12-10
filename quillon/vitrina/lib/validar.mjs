import { parsearHorario, normalizarFono } from './horario.mjs'

export const CATEGORIAS = {
  alojamiento: { nombre: 'Dónde dormir', uno: 'Alojamiento', schema: 'LodgingBusiness' },
  comida: { nombre: 'Dónde comer', uno: 'Comida', schema: 'Restaurant' },
  campo: { nombre: 'Viñas y campo', uno: 'Viña y campo', schema: 'Winery' },
  comercio: { nombre: 'Comercio', uno: 'Comercio', schema: 'Store' },
  servicios: { nombre: 'Servicios', uno: 'Servicios', schema: 'LocalBusiness' }
}

export function slugificar(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
}

// Returns { negocio (cleaned), errores: [], avisos: [] }
export function validarNegocio(raw, archivo = '') {
  const errores = []
  const avisos = []
  const n = { ...raw }
  const donde = archivo ? `${archivo}: ` : ''
  const err = m => errores.push(donde + m)
  const avi = m => avisos.push(donde + m)

  if (!n.nombre || typeof n.nombre !== 'string') err('falta "nombre"')
  n.slug = n.slug ? slugificar(n.slug) : slugificar(n.nombre)
  if (!n.slug) err('no se pudo crear "slug" (la dirección de la página)')
  if (!CATEGORIAS[n.categoria]) err(`"categoria" debe ser una de: ${Object.keys(CATEGORIAS).join(', ')}`)
  if (!n.descripcion) avi('sin "descripcion": la página se verá vacía')
  if (n.descripcion && n.descripcion.length > 600) avi('"descripcion" muy larga (más de 600 letras); acórtala')

  if (n.whatsapp && n.whatsapp !== 'demo' && !normalizarFono(n.whatsapp)) err(`"whatsapp" no parece un celular chileno: "${n.whatsapp}" (ejemplo: +56 9 1234 5678)`)
  if (!n.whatsapp && !n.telefono) err('pon al menos "whatsapp" o "telefono"')

  try { n._semana = parsearHorario(n.horario) } catch (e) { err(`"horario": ${e.message}`) }
  if (!n.horario) avi('sin "horario": no se mostrará si está abierto')

  n.secciones = Array.isArray(n.secciones) ? n.secciones : []
  n.secciones.forEach((s, i) => {
    if (!s.titulo) err(`sección ${i + 1} sin "titulo"`)
    if (!Array.isArray(s.items) || !s.items.length) err(`sección "${s.titulo || i + 1}" sin "items"`)
    for (const it of s.items || []) {
      if (!it.nombre) err(`un producto de "${s.titulo}" no tiene "nombre"`)
      if (it.precio != null && (!Number.isInteger(it.precio) || it.precio < 0)) err(`precio de "${it.nombre}" debe ser un número entero sin puntos (ej: 45000), o null para "Consultar"`)
    }
  })

  if (n.reserva) {
    const unidades = n.secciones.flatMap(s => s.items || []).filter(it => it.unidad === 'noche')
    if (!unidades.length) err('"reserva" activada pero ningún item tiene "unidad": "noche"')
  }
  if (n.pedido) {
    const conPrecio = n.secciones.flatMap(s => s.items || []).filter(it => Number.isInteger(it.precio))
    if (!conPrecio.length) err('"pedido" activado pero ningún producto tiene precio')
    if (n.categoria === 'campo') avi('"pedido" en una viña: vender alcohol a distancia requiere permisos (SAG y patente de alcoholes). Revisa antes de activarlo.')
  }
  if (n.color && !/^#[0-9a-fA-F]{6}$/.test(n.color)) err('"color" debe ser como #2a7f62')
  if (n.fotos && !Array.isArray(n.fotos)) err('"fotos" debe ser una lista: ["portada.jpg"]')
  return { negocio: n, errores, avisos }
}

export function validarSitio(site) {
  const errores = []
  const avisos = []
  if (!site.nombre) errores.push('site.json: falta "nombre"')
  if (site.url && !/^https:\/\/.+\/$/.test(site.url)) errores.push('site.json: "url" debe empezar con https:// y terminar en /')
  if (!site.url) avisos.push('site.json: "url" vacío; los códigos QR y el mapa del sitio usan una dirección de prueba')
  const w = site.contacto && site.contacto.whatsapp
  if (!w) avisos.push('site.json: falta tu WhatsApp en "contacto"; los botones "Súmate" abrirán WhatsApp sin destinatario')
  else if (!normalizarFono(w)) errores.push(`site.json: contacto.whatsapp no parece un celular chileno: "${w}"`)
  return { errores, avisos }
}
