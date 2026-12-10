// Browser behaviour. build.mjs puts lib/horario.mjs (without "export") in front of this file.
const $ = (s, r) => (r || document).querySelector(s)
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s))
const cuerpo = document.body.dataset
const sitio = cuerpo.sitio || 'la guía'

function actualizarEstados() {
  const ahora = ahoraEnChile()
  for (const el of $$('[data-semana]')) {
    let semana
    try { semana = JSON.parse(el.dataset.semana) } catch (e) { continue }
    const e = estadoAhora(semana, ahora.dia, ahora.min)
    el.textContent = textoEstado(e)
    el.classList.toggle('si', !!e.abierto)
    el.classList.toggle('no', !e.abierto && !e.sinDatos)
    const tarjeta = el.closest('.tarjeta')
    if (tarjeta) tarjeta.dataset.abierto = e.abierto ? '1' : '0'
  }
  for (const tr of $$('.horario tr[data-dia]')) tr.classList.toggle('hoy', Number(tr.dataset.dia) === ahora.dia)
}

function hoyEnChile() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

// ---- guide: search, category chips, "open now"
function iniciarGuia() {
  const buscar = $('#buscar')
  if (!buscar) return
  let cat = 'todas'
  let soloAbiertos = false
  const normal = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const filtrar = () => {
    const q = normal(buscar.value.trim())
    let n = 0
    for (const t of $$('.tarjeta')) {
      const ok = (cat === 'todas' || t.dataset.cat === cat) && (!q || normal(t.dataset.texto).includes(q)) && (!soloAbiertos || t.dataset.abierto === '1')
      t.hidden = !ok
      if (ok) n++
    }
    $('#cuenta').textContent = n === 1 ? '1 lugar' : `${n} lugares`
    $('#vacio').hidden = n > 0
  }
  buscar.addEventListener('input', filtrar)
  for (const c of $$('.chip[data-cat]')) {
    c.addEventListener('click', () => {
      cat = c.dataset.cat
      for (const o of $$('.chip[data-cat]')) o.setAttribute('aria-pressed', String(o === c))
      filtrar()
    })
  }
  const abierto = $('#abierto')
  abierto.addEventListener('click', () => {
    soloAbiertos = !soloAbiertos
    abierto.setAttribute('aria-pressed', String(soloAbiertos))
    filtrar()
  })
  const borrar = $('#borrar-filtros')
  if (borrar) borrar.addEventListener('click', () => { buscar.value = ''; cat = 'todas'; soloAbiertos = false; for (const o of $$('.chip')) o.setAttribute('aria-pressed', String(o.dataset.cat === 'todas')); filtrar() })
  filtrar()
}

// ---- order by WhatsApp
function iniciarPedido() {
  const carro = $('#carro')
  if (!carro) return
  const items = $$('.item[data-precio]')
  const cant = new Map(items.map(li => [li, 0]))
  const pintar = () => {
    let total = 0
    const lineas = []
    for (const [li, q] of cant) {
      li.querySelector('output').textContent = q
      if (q > 0) {
        const p = Number(li.dataset.precio)
        total += p * q
        lineas.push(`- ${q} x ${li.dataset.nombre} (${formatoCLP(p * q)})`)
      }
    }
    carro.hidden = lineas.length === 0
    $('#carro-total').textContent = 'Total ' + formatoCLP(total)
    const nombre = $('#p-nombre').value.trim()
    const entrega = $('#p-entrega').value
    const dir = $('#p-direccion').value.trim()
    $('#p-dir-campo').hidden = entrega !== 'Despacho'
    const texto = [`Hola ${cuerpo.negocio}, quiero hacer un pedido:`, ...lineas, `Total: ${formatoCLP(total)}`, `Entrega: ${entrega}${entrega === 'Despacho' && dir ? ' a ' + dir : ''}`, nombre ? `Nombre: ${nombre}` : '', `(Pedido desde ${sitio})`].filter(Boolean).join('\n')
    $('#carro-enviar').href = enlaceWhatsApp(cuerpo.wa, texto)
  }
  for (const li of items) {
    for (const b of $$('button[data-paso]', li)) {
      b.addEventListener('click', () => { cant.set(li, Math.max(0, Math.min(99, cant.get(li) + Number(b.dataset.paso)))); pintar() })
    }
  }
  for (const id of ['#p-nombre', '#p-entrega', '#p-direccion']) $(id).addEventListener('input', pintar)
  pintar()
}

// ---- booking request by WhatsApp
function iniciarReserva() {
  const form = $('#reserva')
  if (!form) return
  const hoy = hoyEnChile()
  $('#r-llegada').min = hoy
  $('#r-salida').min = hoy
  const pintar = () => {
    const op = $('#r-unidad').selectedOptions[0]
    const llegada = $('#r-llegada').value
    const salida = $('#r-salida').value
    const personas = Number($('#r-personas').value) || 0
    const nombre = $('#r-nombre').value.trim()
    const n = noches(llegada, salida)
    const precio = op.dataset.precio ? Number(op.dataset.precio) : null
    const cap = Number(op.dataset.cap) || 0
    const min = Number(form.dataset.minNoches) || 1
    const avisos = []
    if (llegada && llegada < hoy) avisos.push('La llegada ya pasó.')
    if (llegada && salida && n <= 0) avisos.push('La salida debe ser después de la llegada.')
    if (n > 0 && n < min) avisos.push(`Mínimo ${min} noches.`)
    if (cap && personas > cap) avisos.push(`Esta opción es para ${cap} personas como máximo.`)
    let res = ''
    if (n > 0) res = `<b>${n} ${n === 1 ? 'noche' : 'noches'}</b>` + (precio != null ? ` · valor referencial <b>${formatoCLP(precio * n)}</b>` : ' · valor a consultar')
    else res = 'Elige llegada y salida para ver el valor referencial.'
    $('#r-resumen').innerHTML = res + avisos.map(a => `<br><span class="estado no">${a}</span>`).join('')
    const texto = [`Hola ${cuerpo.negocio}, quiero consultar disponibilidad:`, `Opción: ${op.textContent.trim()}`, llegada ? `Llegada: ${fechaCorta(llegada)}` : '', salida ? `Salida: ${fechaCorta(salida)}` : '', n > 0 ? `Noches: ${n}` : '', personas ? `Personas: ${personas}` : '', n > 0 && precio != null ? `Valor referencial: ${formatoCLP(precio * n)}` : '', nombre ? `Nombre: ${nombre}` : '', `(Consulta desde ${sitio})`].filter(Boolean).join('\n')
    $('#r-enviar').href = enlaceWhatsApp(cuerpo.wa, texto)
  }
  form.addEventListener('input', pintar)
  form.addEventListener('submit', e => e.preventDefault())
  pintar()
}

function iniciarCopiar() {
  for (const b of $$('[data-copiar]')) {
    b.addEventListener('click', async () => {
      const original = b.textContent
      try { await navigator.clipboard.writeText(b.dataset.copiar || location.href); b.textContent = 'Enlace copiado' } catch (e) { b.textContent = 'No se pudo copiar' }
      setTimeout(() => { b.textContent = original }, 2000)
    })
  }
}

actualizarEstados()
iniciarGuia()
iniciarPedido()
iniciarReserva()
iniciarCopiar()
setInterval(() => { actualizarEstados(); const b = $('#buscar'); if (b) b.dispatchEvent(new Event('input')) }, 60000)
