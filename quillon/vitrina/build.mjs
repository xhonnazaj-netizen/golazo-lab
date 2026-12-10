// Builds the whole site into dist/: the town guide, one page per business, a QR poster
// per business, the "Súmate" sales page, sitemap.xml and robots.txt.
// Usage: node build.mjs            (uses data/site.json "url" for QR codes and sitemap)
//        node build.mjs --url https://example.github.io/guia/
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'
import { DIAS_LARGO, aHora, formatoCLP, enlaceWhatsApp, normalizarFono } from './lib/horario.mjs'
import { validarNegocio, validarSitio, CATEGORIAS } from './lib/validar.mjs'
import { escena } from './lib/escena.mjs'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const URL_PRUEBA = 'https://guia.example/'

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const json = o => JSON.stringify(o).replace(/</g, '\\u003c')

const ICONO = {
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.5 3 2 6.9 2 11.6c0 2.6 1.4 4.9 3.6 6.5L5 22l4.2-2.3c.9.2 1.8.3 2.8.3 5.5 0 10-3.9 10-8.6S17.5 3 12 3zm-4 10a1.3 1.3 0 110-2.6A1.3 1.3 0 018 13zm4 0a1.3 1.3 0 110-2.6 1.3 1.3 0 010 2.6zm4 0a1.3 1.3 0 110-2.6 1.3 1.3 0 010 2.6z"/></svg>',
  fono: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
  mapa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 00-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z"/></svg>'
}

function head({ titulo, descripcion, raiz, canonical, extra = '', buscar = '', robots = '' }) {
  return `<!DOCTYPE html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
${buscar ? `<meta name="claude:search" content="${esc(buscar)}">\n` : ''}<meta name="description" content="${esc(descripcion)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n<meta property="og:url" content="${esc(canonical)}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:locale" content="es_CL">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="${raiz}assets/vitrina.css">
${extra}</head>`
}

function barraSitio(site, raiz) {
  return `<header class="barra-sitio"><a class="marca" href="${raiz}index.html">${esc(site.nombre)}</a>
<nav aria-label="Secciones"><a href="${raiz}index.html#lugares">Lugares</a><a href="${raiz}index.html#info">Info útil</a><a href="${raiz}sumate/index.html">Súmate a la guía</a></nav></header>`
}

function pie(site, raiz) {
  const c = site.contacto || {}
  return `<footer class="pie-sitio"><p>${esc(site.aviso)}</p>
<p>${esc(site.nombre)} es hecha por ${esc(site.marca)}${c.nombre ? ' · ' + esc(c.nombre) : ''}${c.whatsapp ? ' · WhatsApp ' + esc(c.whatsapp) : ''}${c.email ? ' · ' + esc(c.email) : ''}. <a href="${raiz}sumate/index.html">¿Tienes un negocio? Súmate.</a></p></footer>`
}

const enlaceMapa = n => n.mapa || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([n.nombre, n.direccion, 'Quillón, Chile'].filter(Boolean).join(', '))

function textoDia(rangos) {
  if (!rangos || !rangos.length) return 'Cerrado'
  if (rangos.length === 1 && rangos[0][0] === 0 && rangos[0][1] === 1440) return '24 horas'
  return rangos.map(([a, b]) => `${aHora(a)}–${aHora(b)}`).join(' y ')
}

function tarjeta(n) {
  const cat = CATEGORIAS[n.categoria]
  const texto = [n.nombre, n.lema, n.descripcion, cat.nombre, ...(n.secciones || []).flatMap(s => [s.titulo, ...s.items.map(i => i.nombre)])].join(' ')
  return `<a class="tarjeta" href="${esc(n.slug)}/index.html" data-cat="${n.categoria}" data-texto="${esc(texto)}" style="--acento:${n.color || 'var(--vino)'}">
<span class="cat">${esc(cat.uno)}</span><h3>${esc(n.nombre)}</h3>${n.lema ? `<p>${esc(n.lema)}</p>` : ''}
<span class="pie"><span class="estado" data-semana="${esc(json(n._semana))}"></span>${n.demo ? '<span class="ejemplo">Ejemplo</span>' : ''}</span></a>`
}

function paginaGuia(site, negocios, url) {
  const raiz = ''
  const presentes = Object.keys(CATEGORIAS).filter(k => negocios.some(n => n.categoria === k))
  const orden = [...negocios].sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || a.nombre.localeCompare(b.nombre, 'es'))
  const hayDemo = negocios.some(n => n.demo)
  return `${head({ titulo: site.nombre, descripcion: site.bajada, raiz, canonical: url, buscar: `${site.nombre}: an independent local guide listing places to stay, eat and shop, with search, category filters and an open-now filter. Each listing links to a small business page with prices, opening hours and a WhatsApp button. Painted valley landscape header with hills, a lagoon and vineyard rows; works like a town directory or tourist guide.` })}
<body data-sitio="${esc(site.nombre)}">
${barraSitio(site, raiz)}
<section class="portada">${escena({ semilla: 'guia', etiqueta: 'Cerros, Laguna Avendaño y viñas del valle del Itata' })}
<div class="titulo"><h1>${esc(site.nombre)}</h1><p>${esc(site.bajada)}</p></div></section>
<main>
<section id="lugares" class="envoltura">
<div class="filtros">
<label for="buscar" class="cuenta">Busca por nombre o producto: cabañas, empanadas, vino, gas…</label>
<input id="buscar" class="buscar" type="search" placeholder="Buscar en ${esc(site.nombre)}" autocomplete="off">
<div class="chips" role="group" aria-label="Filtrar">
<button class="chip" data-cat="todas" aria-pressed="true">Todas</button>
${presentes.map(k => `<button class="chip" data-cat="${k}" aria-pressed="false">${esc(CATEGORIAS[k].nombre)}</button>`).join('\n')}
<button class="chip" id="abierto" aria-pressed="false">Abierto ahora</button>
</div>
<p id="cuenta" class="cuenta" aria-live="polite"></p>
${hayDemo ? '<p class="nota">Los lugares marcados «Ejemplo» son negocios ficticios para mostrar cómo se ve la guía.</p>' : ''}
</div>
<div class="tarjetas">${orden.map(tarjeta).join('\n')}</div>
<div id="vacio" class="vacio" hidden><p>No encontramos lugares con ese filtro.</p><button class="btn btn-borde" id="borrar-filtros" type="button">Ver todos</button></div>
</section>
<section id="info" class="banda banda-panel"><div class="envoltura">
<h2>Info útil y emergencias</h2>
<p>Números gratuitos desde cualquier teléfono en Chile.</p>
<div class="numeros">
<div class="numero"><b>132</b><span>Bomberos</span></div>
<div class="numero"><b>130</b><span>CONAF: incendios forestales</span></div>
<div class="numero"><b>131</b><span>SAMU: ambulancia</span></div>
<div class="numero"><b>133</b><span>Carabineros</span></div>
<div class="numero"><b>134</b><span>PDI</span></div>
</div>
<p><b>Incendios forestales.</b> En verano el riesgo en Quillón es alto. No hagas fuego ni quemas, y si ves humo en un cerro llama al 130. Las alertas y evacuaciones oficiales las publica <a href="https://senapred.cl">SENAPRED</a>.</p>
<p><b>Laguna Avendaño.</b> Antes de bañarte, revisa los avisos de la Municipalidad de Quillón: en temporadas anteriores el baño se ha cerrado por calidad del agua.</p>
</div></section>
<section class="banda"><div class="envoltura sumate">
<div><h2>¿Tienes un negocio en Quillón?</h2><p>Una página con tus precios, tu horario y un botón de WhatsApp, más un código QR para tu mostrador. Apareces en esta guía.</p></div>
<div class="acciones"><a class="btn btn-vino" href="sumate/index.html">Ver planes y precios</a></div>
</div></section>
</main>
${pie(site, raiz)}
<script src="assets/vitrina.js" defer></script>
</body></html>
`
}

function jsonLd(n, site, url) {
  if (n.demo) return ''
  const semana = n._semana || []
  const dias = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const horas = []
  semana.forEach((rs, d) => (rs || []).forEach(([a, b]) => horas.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: dias[d], opens: aHora(a), closes: b === 1440 ? '23:59' : aHora(b) })))
  const o = {
    '@context': 'https://schema.org', '@type': CATEGORIAS[n.categoria].schema, name: n.nombre, description: n.descripcion, url,
    telephone: n.telefono || (normalizarFono(n.whatsapp) ? '+' + normalizarFono(n.whatsapp) : undefined),
    address: { '@type': 'PostalAddress', streetAddress: n.direccion, addressLocality: n.comuna || 'Quillón', addressRegion: 'Ñuble', addressCountry: 'CL' },
    openingHoursSpecification: horas.length ? horas : undefined
  }
  return `<script type="application/ld+json">${json(o)}</script>\n`
}

function itemHtml(it, conCarro) {
  const unidad = it.unidad ? ` <span class="unidad">/ ${esc(it.unidad)}</span>` : ''
  const carro = conCarro && Number.isInteger(it.precio)
  return `<li class="item"${carro ? ` data-precio="${it.precio}" data-nombre="${esc(it.nombre)}"` : ''}>
<span class="nom">${esc(it.nombre)}</span><span class="precio">${formatoCLP(it.precio)}${unidad}</span>
${it.detalle ? `<span class="det">${esc(it.detalle)}</span>` : ''}${carro ? `<span class="cantidad"><button type="button" data-paso="-1" aria-label="Quitar ${esc(it.nombre)}">−</button><output aria-label="Cantidad">0</output><button type="button" data-paso="1" aria-label="Agregar ${esc(it.nombre)}">+</button></span>` : ''}</li>`
}

function paginaNegocio(n, site, url, fotos) {
  const raiz = '../'
  const cat = CATEGORIAS[n.categoria]
  const wa = n.whatsapp === 'demo' ? (site.contacto && site.contacto.whatsapp) || '' : n.whatsapp || ''
  const saludo = `Hola ${n.nombre}, vi su página en ${site.nombre} y quiero consultar: `
  const unidades = n.secciones.flatMap(s => s.items).filter(it => it.unidad === 'noche')
  const portada = fotos.length
    ? `<img src="${esc(fotos[0])}" alt="${esc(n.nombre)}" style="width:100%;height:clamp(220px,38vw,400px);object-fit:cover">`
    : escena({ categoria: n.categoria, semilla: n.slug, etiqueta: `Ilustración: ${cat.uno.toLowerCase()} en el valle` })
  const reserva = n.reserva ? `<section class="seccion" aria-labelledby="t-reserva"><h2 id="t-reserva">Consulta disponibilidad</h2>
<form id="reserva" class="form" data-min-noches="${Number(n.reserva.minNoches) || 1}">
<label class="ancho">Opción<select id="r-unidad">${unidades.map((u, i) => `<option value="${i}"${Number.isInteger(u.precio) ? ` data-precio="${u.precio}"` : ''}${u.capacidad ? ` data-cap="${u.capacidad}"` : ''}>${esc(u.nombre)}${Number.isInteger(u.precio) ? ' · ' + formatoCLP(u.precio) + ' por noche' : ''}</option>`).join('')}</select></label>
<label>Llegada<input id="r-llegada" type="date"></label>
<label>Salida<input id="r-salida" type="date"></label>
<label>Personas<input id="r-personas" type="number" min="1" max="20" value="2" inputmode="numeric"></label>
<label>Tu nombre<input id="r-nombre" type="text" autocomplete="name"></label>
<p id="r-resumen" class="resumen ancho" aria-live="polite"></p>
<a id="r-enviar" class="btn btn-wa ancho" href="${esc(enlaceWhatsApp(wa, saludo))}">${ICONO.chat}Enviar consulta por WhatsApp</a>
<p class="nota ancho">${n.reserva.nota ? esc(n.reserva.nota) + ' ' : ''}La reserva queda confirmada cuando ${esc(n.nombre)} te responde.</p>
</form></section>` : ''
  const pedido = n.pedido ? `<section class="seccion" aria-labelledby="t-pedido"><h2 id="t-pedido">Tu pedido</h2>
<p>Suma productos con <b>+</b> y envía el pedido por WhatsApp. ${esc(n.nombre)} confirma disponibilidad y total.</p>
<div class="form"><label>Tu nombre<input id="p-nombre" type="text" autocomplete="name"></label>
<label>Entrega<select id="p-entrega"><option>Retiro en el local</option>${n.pedido.despacho ? '<option>Despacho</option>' : ''}</select></label>
<label id="p-dir-campo" class="ancho" hidden>Dirección de despacho<input id="p-direccion" type="text" autocomplete="street-address"></label></div>
${n.pedido.despacho ? `<p class="nota">${esc(n.pedido.despacho)}</p>` : ''}</section>` : ''
  const horario = n.horario ? `<section class="seccion" aria-labelledby="t-horario"><h2 id="t-horario">Horario</h2>
<table class="horario"><tbody>${DIAS_LARGO.map((d, i) => `<tr data-dia="${i}"><td>${d[0].toUpperCase() + d.slice(1)}</td><td>${textoDia(n._semana[i])}</td></tr>`).join('')}</tbody></table>
${n.horarioNota ? `<p class="nota">${esc(n.horarioNota)}</p>` : ''}</section>` : ''
  const redes = [n.instagram && `<a href="${esc(n.instagram)}">Instagram</a>`, n.facebook && `<a href="${esc(n.facebook)}">Facebook</a>`].filter(Boolean).join(' · ')
  return `${head({
    titulo: `${n.nombre} · ${site.nombre}`, descripcion: n.lema || n.descripcion || n.nombre, raiz, canonical: url,
    robots: n.demo ? 'noindex' : '', extra: jsonLd(n, site, url)
  })}
<body data-wa="${esc(normalizarFono(wa))}" data-negocio="${esc(n.nombre)}" data-sitio="${esc(site.nombre)}" style="--acento:${n.color || 'var(--vino)'}">
${barraSitio(site, raiz)}
<div class="portada">${portada}</div>
<main class="envoltura angosta">
<div class="negocio-cab">${n.demo ? '<p><span class="ejemplo">Negocio de ejemplo: nombre, precios y datos son ficticios</span></p>' : ''}
<h1>${esc(n.nombre)}</h1>${n.lema ? `<p class="lema">${esc(n.lema)}</p>` : ''}
<span class="estado" data-semana="${esc(json(n._semana))}"></span></div>
<div class="acciones"><a class="btn btn-wa" href="${esc(enlaceWhatsApp(wa, saludo))}">${ICONO.chat}WhatsApp</a>
${n.telefono ? `<a class="btn btn-borde" href="tel:${esc(n.telefono.replace(/\s/g, ''))}">${ICONO.fono}${esc(n.telefono)}</a>` : ''}
<a class="btn btn-borde" href="${esc(enlaceMapa(n))}">${ICONO.mapa}Cómo llegar</a></div>
${n.descripcion ? `<section class="seccion"><p>${esc(n.descripcion)}</p>${n.direccion ? `<p class="nota">${esc(n.direccion)}${n.comuna ? '' : ', Quillón'}</p>` : ''}</section>` : ''}
${fotos.length > 1 ? `<div class="galeria" tabindex="0" aria-label="Fotos">${fotos.slice(1).map(f => `<img src="${esc(f)}" alt="" loading="lazy">`).join('')}</div>` : ''}
${reserva}
${n.secciones.map(s => `<section class="seccion"><h2>${esc(s.titulo)}</h2>${s.nota ? `<p class="nota">${esc(s.nota)}</p>` : ''}<ul class="items">${s.items.map(it => itemHtml(it, !!n.pedido)).join('')}</ul></section>`).join('\n')}
${pedido}
${horario}
${n.pagos && n.pagos.length ? `<section class="seccion"><h2>Formas de pago</h2><ul class="pagos">${n.pagos.map(p => `<li>${esc(p)}</li>`).join('')}</ul></section>` : ''}
<section class="seccion"><p>${redes ? redes + ' · ' : ''}<button class="btn btn-borde" type="button" data-copiar="${esc(url)}">Copiar enlace de esta página</button></p>
${n.actualizado ? `<p class="nota">Precios y horario actualizados el ${esc(n.actualizado)}.</p>` : ''}</section>
</main>
${n.pedido ? `<div id="carro" class="carro" hidden><span id="carro-total" class="total"></span><a id="carro-enviar" class="btn btn-wa" href="#">${ICONO.chat}Enviar pedido</a></div>` : ''}
<footer class="pie-sitio"><p>Página hecha por ${esc(site.marca)} para ${esc(site.nombre)}. <a href="${raiz}sumate/index.html">¿Quieres una así para tu negocio?</a></p></footer>
<script src="${raiz}assets/vitrina.js" defer></script>
</body></html>
`
}

async function paginaQR(n, site, url, esPrueba) {
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#13242e', light: '#ffffff' } })
  return `<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Código QR · ${esc(n.nombre)}</title><meta name="robots" content="noindex">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@400;800&display=swap">
<style>
@page{size:A5;margin:12mm}
*{box-sizing:border-box}
body{margin:0;font:16px/1.4 Overpass,system-ui,sans-serif;color:#13242e;background:#fff}
.afiche{max-width:148mm;margin:0 auto;padding:24px;text-align:center;border-top:14px solid ${n.color || '#8c1c3c'}}
h1{font-weight:800;font-size:34px;line-height:1.05;margin:12px 0}
.qr{width:min(100%,90mm);margin:10px auto}
.qr svg{width:100%;height:auto;display:block}
.grande{font-size:22px;font-weight:800;margin:8px 0}
.url{font-size:14px;overflow-wrap:anywhere;color:#4f6670}
.prueba{background:#fff3cd;border:1px solid #e0b100;padding:10px;border-radius:8px;font-size:14px;margin:12px 0}
.ayuda{font-size:14px;color:#4f6670;margin-top:24px}
@media print{.ayuda,.prueba{display:none}}
</style></head><body><div class="afiche">
${esPrueba ? '<p class="prueba">QR de prueba: falta la dirección del sitio en data/site.json ("url"). Corrígela y vuelve a construir antes de imprimir.</p>' : ''}
<h1>${esc(n.nombre)}</h1>
<p class="grande">Escanea y mira precios, horario y escríbenos por WhatsApp</p>
<div class="qr">${svg}</div>
<p class="url">${esc(url)}</p>
<p class="url">${esc(site.nombre)}</p>
<p class="ayuda">Imprime esta página en tamaño A5 o carta (menú del navegador → Imprimir). Plastifícala para el mostrador.</p>
</div></body></html>
`
}

function paginaSumate(site, negocios) {
  const raiz = '../'
  const c = site.contacto || {}
  const wa = enlaceWhatsApp(c.whatsapp || '', `Hola, vi ${site.nombre} y quiero una página para mi negocio. Mi negocio es: `)
  const ejemplos = negocios.filter(n => n.demo)
  return `${head({ titulo: `Súmate · ${site.nombre}`, descripcion: `Página con precios, horario, WhatsApp y código QR para negocios de Quillón.`, raiz })}
<body data-sitio="${esc(site.nombre)}">
${barraSitio(site, raiz)}
<div class="portada">${escena({ categoria: 'comercio', semilla: 'sumate', etiqueta: 'Ilustración de un almacén en el valle' })}
<div class="titulo"><h1>Que te encuentren y te escriban</h1><p>Precios, horario, WhatsApp y código QR para tu negocio.</p></div></div>
<main class="envoltura">
<section class="banda" style="padding-top:20px"><h2>Planes</h2>
<p>Tu página con precios, horario y botón de WhatsApp, un afiche con código QR para el mostrador, y tu negocio en ${esc(site.nombre)}.</p>
<div class="planes">${site.planes.map(p => `<div class="plan${p.recomendado ? ' recomendado' : ''}"><h3>${esc(p.nombre)}</h3>
<div><span class="precio-plan">${p.desde ? 'desde ' : ''}${formatoCLP(p.instalacion)}</span> <span class="mes">${p.mensual ? 'instalación' : 'pago único'}</span></div>
${p.mensual ? `<div><span class="precio-plan">${formatoCLP(p.mensual)}</span> <span class="mes">al mes</span></div>` : ''}
<p>${esc(p.para)}</p><ul>${p.incluye.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
${site.notaPrecios ? `<p class="nota">${esc(site.notaPrecios)}</p>` : ''}
<div class="acciones"><a class="btn btn-wa" href="${esc(wa)}">${ICONO.chat}Escríbeme por WhatsApp</a></div>
</section>
<section class="banda" style="padding-top:0"><h2>Cómo funciona</h2>
<ol><li>Me cuentas de tu negocio en 15 minutos: qué vendes, precios, horario y fotos.</li>
<li>En dos días te muestro tu página funcionando en tu celular.</li>
<li>Si te gusta, la publicamos, te entrego el código QR impreso y dejamos tu ficha de Google Maps al día.</li>
<li>Cuando cambien tus precios u horario, me mandas un WhatsApp y lo actualizo.</li></ol>
${ejemplos.length ? `<h2 style="margin-top:28px">Mira ejemplos</h2><p>${ejemplos.map(n => `<a href="../${esc(n.slug)}/index.html">${esc(n.nombre)}</a>`).join(' · ')}</p><p class="nota">Son negocios ficticios para mostrar cómo funciona.</p>` : ''}
</section>
<section class="banda" style="padding-top:0"><h2>Preguntas</h2>
${site.preguntas.map(q => `<details><summary>${esc(q.p)}</summary><p>${esc(q.r)}</p></details>`).join('')}
</section>
</main>
${pie(site, raiz)}
<script src="${raiz}assets/vitrina.js" defer></script>
</body></html>
`
}

function leerJSON(f) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { throw new Error(`${path.basename(f)}: JSON con error (${e.message}). Revisa comas y comillas.`) }
}

export async function construir({ raiz = DIR, salida, url } = {}) {
  salida = salida || path.join(raiz, 'dist')
  const site = leerJSON(path.join(raiz, 'data', 'site.json'))
  if (url) site.url = url
  const r = validarSitio(site)
  const errores = [...r.errores]
  const avisos = [...r.avisos]
  const base = site.url || URL_PRUEBA
  const dirNeg = path.join(raiz, 'data', 'negocios')
  const archivos = fs.readdirSync(dirNeg).filter(f => f.endsWith('.json') && !f.startsWith('_')).sort()
  const negocios = []
  const slugs = new Set()
  for (const f of archivos) {
    let raw
    try { raw = leerJSON(path.join(dirNeg, f)) } catch (e) { errores.push(e.message); continue }
    if (raw.publicado === false) continue
    const v = validarNegocio(raw, f)
    errores.push(...v.errores)
    avisos.push(...v.avisos)
    if (slugs.has(v.negocio.slug)) errores.push(`${f}: el slug "${v.negocio.slug}" ya lo usa otro negocio`)
    slugs.add(v.negocio.slug)
    negocios.push(v.negocio)
  }
  if (errores.length) return { ok: false, errores, avisos }

  fs.rmSync(salida, { recursive: true, force: true })
  fs.mkdirSync(path.join(salida, 'assets'), { recursive: true })
  fs.copyFileSync(path.join(raiz, 'assets', 'vitrina.css'), path.join(salida, 'assets', 'vitrina.css'))
  const compartido = fs.readFileSync(path.join(raiz, 'lib', 'horario.mjs'), 'utf8').replace(/^export /gm, '')
  const cliente = fs.readFileSync(path.join(raiz, 'assets', 'cliente.js'), 'utf8')
  fs.writeFileSync(path.join(salida, 'assets', 'vitrina.js'), `(() => {\n'use strict'\n${compartido}\n${cliente}\n})()\n`)

  const paginas = ['index.html']
  for (const n of negocios) {
    const dir = path.join(salida, n.slug)
    fs.mkdirSync(dir, { recursive: true })
    const fotos = []
    for (const foto of n.fotos || []) {
      const origen = path.join(raiz, 'data', 'fotos', n.slug, foto)
      if (!fs.existsSync(origen)) { errores.push(`${n.slug}: no encuentro la foto data/fotos/${n.slug}/${foto}`); continue }
      const kb = fs.statSync(origen).size / 1024
      if (kb > 400) avisos.push(`${n.slug}: la foto ${foto} pesa ${Math.round(kb)} KB; achícala a menos de 400 KB para celulares con poca señal`)
      fs.copyFileSync(origen, path.join(dir, foto))
      fotos.push(foto)
    }
    const urlN = base + n.slug + '/'
    fs.writeFileSync(path.join(dir, 'index.html'), paginaNegocio(n, site, urlN, fotos))
    fs.writeFileSync(path.join(dir, 'qr.html'), await paginaQR(n, site, urlN, !site.url))
    paginas.push(`${n.slug}/index.html`, `${n.slug}/qr.html`)
  }
  if (errores.length) return { ok: false, errores, avisos }
  fs.writeFileSync(path.join(salida, 'index.html'), paginaGuia(site, negocios, site.url || ''))
  fs.mkdirSync(path.join(salida, 'sumate'), { recursive: true })
  fs.writeFileSync(path.join(salida, 'sumate', 'index.html'), paginaSumate(site, negocios))
  paginas.push('sumate/index.html')
  fs.writeFileSync(path.join(salida, '404.html'), `${head({ titulo: 'Página no encontrada', descripcion: '', raiz: site.url || './' })}<body><main class="envoltura banda"><h1>No encontramos esa página</h1><p><a href="${esc(site.url || './')}index.html">Volver a ${esc(site.nombre)}</a></p></main></body></html>\n`)
  if (site.url) {
    const hoy = new Date().toISOString().slice(0, 10)
    const urls = [base, base + 'sumate/', ...negocios.filter(n => !n.demo).map(n => base + n.slug + '/')]
    fs.writeFileSync(path.join(salida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${esc(u)}</loc><lastmod>${hoy}</lastmod></url>`).join('\n')}\n</urlset>\n`)
    fs.writeFileSync(path.join(salida, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`)
  }
  return { ok: true, errores: [], avisos, paginas, negocios: negocios.length }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--url')
  const url = i > 0 ? process.argv[i + 1] : undefined
  const r = await construir({ url })
  for (const a of r.avisos) console.log('Aviso:', a)
  if (!r.ok) {
    for (const e of r.errores) console.error('ERROR:', e)
    console.error(`\nNo se construyó el sitio: corrige ${r.errores.length} error(es).`)
    process.exit(1)
  }
  console.log(`\nListo: ${r.negocios} negocio(s), ${r.paginas.length} páginas en dist/. Míralo con: npm run ver`)
}
