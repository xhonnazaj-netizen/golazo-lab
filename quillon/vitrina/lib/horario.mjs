// Shared logic used by the build (Node) AND copied into the browser script.
// Keep it free of imports and of Node-only APIs: build.mjs strips the word
// "export" and inlines this file into assets/vitrina.js.

export const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
export const DIAS_LARGO = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

// "09:00" -> 540 ; returns NaN when malformed
export function aMinutos(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm).trim())
  if (!m) return NaN
  const h = Number(m[1])
  const mi = Number(m[2])
  if (h > 24 || mi > 59 || (h === 24 && mi !== 0)) return NaN
  return h * 60 + mi
}

export function aHora(min) {
  const m = ((min % 1440) + 1440) % 1440
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}

function quitarTildes(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
}

// "lun-vie" -> [0..4] ; "sab,dom" -> [5,6] ; "todos" -> [0..6]
export function diasDeClave(clave) {
  const out = []
  for (const parte of quitarTildes(clave).toLowerCase().split(',')) {
    const p = parte.trim()
    if (!p) continue
    if (p === 'todos' || p === 'todos los dias' || p === 'diario') {
      for (let i = 0; i < 7; i++) out.push(i)
      continue
    }
    const r = p.replace(/\s+a\s+/g, '-').split('-').map(x => {
      const t = x.trim()
      const i = DIAS.indexOf(t)
      return i >= 0 ? i : DIAS_LARGO.map(quitarTildes).indexOf(t)
    })
    if (r.some(i => i < 0) || r.length > 2) throw new Error(`día no reconocido: "${parte.trim()}" (usa lun, mar, mie, jue, vie, sab, dom o "lunes a viernes")`)
    if (r.length === 1) out.push(r[0])
    else for (let i = r[0]; ; i = (i + 1) % 7) { out.push(i); if (i === r[1]) break }
  }
  return out
}

// "09:00-13:30, 15:00-19:00" -> [[540,810],[900,1140]] ; "cerrado" -> [] ; "24h" -> [[0,1440]]
export function rangosDeValor(valor) {
  const v = quitarTildes(valor).toLowerCase().trim()
  if (v === 'cerrado' || v === '') return []
  if (v === '24h' || v === '24 horas') return [[0, 1440]]
  return v.split(',').map(t => {
    const [a, b] = t.split('-').map(aMinutos)
    if (Number.isNaN(a) || Number.isNaN(b) || a === b) throw new Error(`horario no válido: "${t.trim()}" (usa 09:00-19:00)`)
    return [a, b]
  })
}

// { "lun-vie": "09:00-19:00", "sab": "10:00-14:00", "dom": "cerrado" } -> array of 7 lists of ranges.
// A range whose end is before its start runs past midnight (e.g. 19:00-02:00).
export function parsearHorario(h) {
  const semana = [null, null, null, null, null, null, null]
  if (!h) return semana
  for (const [clave, valor] of Object.entries(h)) {
    const rangos = rangosDeValor(valor)
    for (const d of diasDeClave(clave)) semana[d] = rangos
  }
  return semana
}

// dia: 0 = lunes ... 6 = domingo ; min: minutes since midnight.
// Returns { abierto, hasta } or { abierto:false, abre:{dia,min} } or { sinDatos:true }.
export function estadoAhora(semana, dia, min) {
  if (!semana || semana.every(d => d === null)) return { sinDatos: true }
  const hoy = semana[dia] || []
  for (const [a, b] of hoy) {
    if (b > a && min >= a && min < b) return { abierto: true, hasta: b === 1440 && a === 0 ? null : b }
    if (b < a && min >= a) return { abierto: true, hasta: b }
  }
  const ayer = semana[(dia + 6) % 7] || []
  for (const [a, b] of ayer) if (b < a && min < b) return { abierto: true, hasta: b }
  for (let k = 0; k < 8; k++) {
    const d = (dia + k) % 7
    const inicios = (semana[d] || []).map(r => r[0]).filter(a => k > 0 || a > min).sort((x, y) => x - y)
    if (inicios.length) return { abierto: false, abre: { dia: d, min: inicios[0], enDias: k } }
  }
  return { abierto: false }
}

export function textoEstado(e) {
  if (e.sinDatos) return ''
  if (e.abierto) return e.hasta == null ? 'Abierto ahora' : `Abierto · cierra ${aHora(e.hasta)}`
  if (!e.abre) return 'Cerrado'
  const cuando = e.abre.enDias === 0 ? 'hoy' : e.abre.enDias === 1 ? 'mañana' : DIAS_LARGO[e.abre.dia]
  return `Cerrado · abre ${cuando} ${aHora(e.abre.min)}`
}

// Day and minutes in Chile, whatever the visitor's own time zone.
export function ahoraEnChile(fecha) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const p = {}
  for (const x of f.formatToParts(fecha || new Date())) p[x.type] = x.value
  const dia = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday)
  return { dia, min: Number(p.hour) * 60 + Number(p.minute) }
}

export function formatoCLP(n) {
  if (n == null || n === '' || Number.isNaN(Number(n))) return 'Consultar'
  const v = Math.round(Number(n))
  return (v < 0 ? '-$' : '$') + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

// Chilean numbers: accepts "+56 9 1234 5678", "912345678", "56912345678". Returns "56912345678" or "".
export function normalizarFono(f) {
  let d = String(f || '').replace(/\D/g, '')
  if (d.length === 9 && d[0] === '9') d = '56' + d
  if (d.length === 8) d = '569' + d
  return /^56\d{9}$/.test(d) ? d : ''
}

export function enlaceWhatsApp(numero, texto) {
  const n = normalizarFono(numero)
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto || '')
}

// "2027-01-09" -> nights between two date-input values, counted on the calendar (no time zone drift)
export function noches(desde, hasta) {
  const p = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN }
  const n = Math.round((p(hasta) - p(desde)) / 86400000)
  return Number.isFinite(n) ? n : 0
}

export function fechaCorta(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '')
  if (!m) return ''
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  const dia = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getUTCDay()]
  const mes = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][d.getUTCMonth()]
  return `${dia} ${+m[3]} ${mes} ${m[1]}`
}
