// Draws the Itata valley landscape (hills, Laguna Avendaño, vineyard rows, pines)
// with one subject per business category. Colours come from CSS variables, so the
// same SVG works in light and dark themes and takes each business's accent colour.

function azar(semilla) {
  let s = semilla % 2147483647
  if (s <= 0) s += 2147483646
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function hashTexto(t) {
  let h = 7
  for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) % 2147483647
  return h
}

const pino = (x, y, h) => {
  const w = h * 0.42
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path class="e-pino" d="M0 ${-h} L${w} ${-h * 0.18} L${-w} ${-h * 0.18}Z"/><path class="e-pino-luz" d="M0 ${-h} L${-w} ${-h * 0.18} L${-w * 0.25} ${-h * 0.18}Z"/><rect class="e-tronco" x="-2" y="${-h * 0.2}" width="4" height="${h * 0.2}"/></g>`
}

const SUJETOS = {
  alojamiento: `
    <ellipse class="e-sombra" cx="80" cy="132" rx="120" ry="12"/>
    <rect class="e-muro" x="10" y="62" width="140" height="70"/>
    <rect class="e-muro-sombra" x="110" y="62" width="40" height="70"/>
    <path class="e-acento" d="M-6 70 L80 2 L166 70 L150 74 L80 20 L10 74Z"/>
    <path class="e-acento-luz" d="M-6 70 L80 2 L80 20 L10 74Z"/>
    <rect class="e-ventana" x="28" y="80" width="30" height="26" rx="2"/>
    <path class="e-marco" d="M43 80v26M28 93h30"/>
    <rect class="e-puerta" x="88" y="84" width="26" height="48" rx="2"/>
    <rect class="e-muro-sombra" x="120" y="18" width="12" height="34"/>
    <path class="e-humo" d="M126 14c-8-10 8-14 0-26s8-16 2-26"/>`,
  comida: `
    <ellipse class="e-sombra" cx="80" cy="134" rx="112" ry="12"/>
    <rect class="e-mesa" x="-20" y="112" width="200" height="12" rx="3"/>
    <path class="e-greda" d="M14 54 h132 c0 40-22 60-66 60s-66-20-66-60z"/>
    <path class="e-greda-sombra" d="M100 54 h46 c0 40-22 60-66 60 c30-8 22-40 20-60z"/>
    <ellipse class="e-greda-borde" cx="80" cy="54" rx="68" ry="12"/>
    <ellipse class="e-caldo" cx="80" cy="54" rx="58" ry="8"/>
    <path class="e-humo" d="M52 36c-8-10 8-14 0-26M80 30c-8-10 8-14 0-28M108 36c-8-10 8-14 0-26"/>
    <path class="e-acento" d="M150 112 l26 -54 l8 4 l-24 50z"/>`,
  campo: `
    <ellipse class="e-sombra" cx="80" cy="134" rx="118" ry="12"/>
    <path class="e-barrica" d="M6 70 q74 -26 148 0 q10 30 0 60 q-74 22 -148 0 q-10 -30 0 -60z"/>
    <path class="e-barrica-sombra" d="M110 60 q30 4 44 10 q10 30 0 60 q-20 8 -44 10 q16 -40 0 -80z"/>
    <path class="e-aro" d="M30 64 q-8 36 0 70M130 64 q8 36 0 70"/>
    <ellipse class="e-tapa" cx="6" cy="100" rx="10" ry="30"/>
    <g class="e-uva">${[[150, 8], [164, 8], [178, 8], [157, 21], [171, 21], [164, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y + 4}" r="8"/>`).join('')}</g>
    <path class="e-hoja" d="M160 2 q12 -20 30 -12 q-6 14 -30 12z"/>`,
  comercio: `
    <ellipse class="e-sombra" cx="80" cy="134" rx="120" ry="12"/>
    <rect class="e-muro" x="0" y="30" width="160" height="102"/>
    <rect class="e-muro-sombra" x="120" y="30" width="40" height="102"/>
    <rect class="e-letrero" x="18" y="10" width="124" height="22" rx="3"/>
    <g>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path class="${i % 2 ? 'e-toldo' : 'e-acento'}" d="M${-6 + i * 21.5} 38 h21.5 v18 q-10.75 10 -21.5 0z"/>`).join('')}</g>
    <rect class="e-ventana" x="14" y="72" width="56" height="40" rx="2"/>
    <rect class="e-puerta" x="92" y="70" width="30" height="62" rx="2"/>`,
  servicios: `
    <ellipse class="e-sombra" cx="80" cy="134" rx="124" ry="10"/>
    <path class="e-acento" d="M-10 120 v-46 q0 -8 8 -10 l50 -6 l26 -30 h70 q10 0 10 10 v82z"/>
    <path class="e-acento-luz" d="M-10 74 q0 -8 8 -10 l50 -6 l26 -30 h70 q10 0 10 10 v8 h-84 l-24 28 z"/>
    <path class="e-ventana" d="M60 58 l20 -24 h26 v24z"/>
    <rect class="e-ventana" x="112" y="34" width="30" height="24" rx="2"/>
    <rect class="e-muro-sombra" x="-10" y="108" width="164" height="12"/>
    <circle class="e-rueda" cx="22" cy="122" r="16"/><circle class="e-llanta" cx="22" cy="122" r="6"/>
    <circle class="e-rueda" cx="118" cy="122" r="16"/><circle class="e-llanta" cx="118" cy="122" r="6"/>`
}

// opts: { categoria, semilla, sinSujeto }
export function escena(opts = {}) {
  const r = azar(hashTexto(opts.semilla || 'quillon'))
  const pinos = []
  // pines only on the right: the left sky stays clear for the page title
  for (let x = 580; x < 1200; x += 22 + r() * 30) {
    const y = 236 + Math.sin(x / 140) * 14 + r() * 8
    pinos.push(pino(x, y, 26 + r() * 26))
  }
  const filas = []
  for (let i = 0; i < 9; i++) {
    const y0 = 318 + i * 12
    filas.push(`<path class="e-fila" d="M${560 - i * 30} ${y0 + 18} Q 900 ${y0 - 30 + i * 2} 1220 ${y0 + 6}"/>`)
  }
  const sujeto = opts.sinSujeto || !SUJETOS[opts.categoria] ? '' : `<g transform="translate(650 226) scale(1.05)">${SUJETOS[opts.categoria]}</g>`
  return `<svg class="escena" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${opts.etiqueta || 'Paisaje de cerros, laguna y viñas'}">
<defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="e-cielo1"/><stop offset="1" class="e-cielo2"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="e-agua1"/><stop offset="1" class="e-agua2"/></linearGradient></defs>
<rect width="1200" height="420" fill="url(#cielo)"/>
<circle class="e-sol" cx="1000" cy="128" r="44"/>
<path class="e-cerro3" d="M0 214 Q 160 150 330 196 T 690 178 T 1010 168 T 1200 190 V420 H0Z"/>
<path class="e-cerro2" d="M0 250 Q 200 196 420 236 T 820 222 T 1200 236 V420 H0Z"/>
${pinos.join('')}
<path fill="url(#agua)" d="M-10 300 Q 120 262 330 272 Q 520 282 600 300 Q 470 330 250 336 Q 80 338 -10 330Z"/>
<path class="e-brillo" d="M70 292 h90 M210 284 h120 M140 306 h70 M360 300 h80"/>
<path class="e-prado" d="M-10 342 Q 140 356 320 348 Q 500 338 640 300 Q 760 290 900 300 V420 H-10Z"/>
<path class="e-orilla" d="M-10 328 Q 120 344 300 338 Q 480 330 610 300 L 640 302 Q 500 342 320 350 Q 140 358 -10 344Z"/>
<path class="e-cerro1" d="M560 420 Q 660 310 880 300 T 1220 300 V420Z"/>
${filas.join('')}
${sujeto}
</svg>`
}
