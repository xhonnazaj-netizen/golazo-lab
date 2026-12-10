// Run with: npm test   (uses Node's built-in test runner, no extra packages)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parsearHorario, estadoAhora, textoEstado, formatoCLP, normalizarFono, enlaceWhatsApp, noches, fechaCorta, ahoraEnChile, diasDeClave } from '../lib/horario.mjs'
import { validarNegocio, slugificar } from '../lib/validar.mjs'
import { construir } from '../build.mjs'

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const H = (h, m = 0) => h * 60 + m

test('day keys: ranges, lists, accents, wrap-around', () => {
  assert.deepEqual(diasDeClave('lun-vie'), [0, 1, 2, 3, 4])
  assert.deepEqual(diasDeClave('sáb,dom'), [5, 6])
  assert.deepEqual(diasDeClave('vie-lun'), [4, 5, 6, 0])
  assert.equal(diasDeClave('todos').length, 7)
  assert.deepEqual(diasDeClave('lunes a viernes'), [0, 1, 2, 3, 4])
  assert.deepEqual(diasDeClave('Sábado, domingo'), [5, 6])
  assert.throws(() => diasDeClave('lunesss'))
  assert.throws(() => diasDeClave('finde'))
})

test('open / closed with split hours', () => {
  const s = parsearHorario({ 'lun-vie': '09:00-13:30, 15:00-19:00', sab: '10:00-14:00', dom: 'cerrado' })
  assert.deepEqual(estadoAhora(s, 0, H(10)), { abierto: true, hasta: H(13, 30) })
  assert.equal(textoEstado(estadoAhora(s, 0, H(14))), 'Cerrado · abre hoy 15:00')
  assert.equal(textoEstado(estadoAhora(s, 4, H(20))), 'Cerrado · abre mañana 10:00')
  assert.equal(textoEstado(estadoAhora(s, 5, H(15))), 'Cerrado · abre lunes 09:00')
  assert.equal(textoEstado(estadoAhora(s, 6, H(12))), 'Cerrado · abre mañana 09:00')
})

test('hours past midnight', () => {
  const s = parsearHorario({ 'vie,sab': '19:00-02:00' })
  assert.equal(estadoAhora(s, 4, H(23)).abierto, true)
  assert.equal(estadoAhora(s, 5, H(1, 30)).abierto, true)
  assert.equal(estadoAhora(s, 6, H(1, 30)).abierto, true)
  assert.equal(estadoAhora(s, 6, H(3)).abierto, false)
  assert.equal(textoEstado(estadoAhora(s, 4, H(23))), 'Abierto · cierra 02:00')
})

test('24h, no data, bad input', () => {
  assert.equal(textoEstado(estadoAhora(parsearHorario({ todos: '24h' }), 2, H(3))), 'Abierto ahora')
  assert.equal(textoEstado(estadoAhora(parsearHorario(undefined), 2, H(3))), '')
  assert.throws(() => parsearHorario({ lun: '9-18' }))
  assert.throws(() => parsearHorario({ lun: '25:00-26:00' }))
})

test('Chile time is read in America/Santiago, not the visitor zone', () => {
  // 2027-01-15 is a Friday. 15:00 UTC is 12:00 in Chile (summer time, UTC-3).
  assert.deepEqual(ahoraEnChile(new Date(Date.UTC(2027, 0, 15, 15, 0))), { dia: 4, min: H(12) })
  // 2027-07-15 15:00 UTC is 11:00 in Chile (winter time, UTC-4).
  assert.deepEqual(ahoraEnChile(new Date(Date.UTC(2027, 6, 15, 15, 0))), { dia: 3, min: H(11) })
})

test('pesos, phones, WhatsApp links, dates', () => {
  assert.equal(formatoCLP(45000), '$45.000')
  assert.equal(formatoCLP(1234567), '$1.234.567')
  assert.equal(formatoCLP(null), 'Consultar')
  assert.equal(normalizarFono('+56 9 1234 5678'), '56912345678')
  assert.equal(normalizarFono('912345678'), '56912345678')
  assert.equal(normalizarFono('42 221 1234'), '')
  assert.equal(enlaceWhatsApp('912345678', 'Hola & chao'), 'https://wa.me/56912345678?text=Hola%20%26%20chao')
  assert.equal(enlaceWhatsApp('', 'x'), 'https://wa.me/?text=x')
  assert.equal(noches('2027-01-09', '2027-01-11'), 2)
  assert.equal(noches('2027-02-27', '2027-03-02'), 3)
  assert.equal(noches('', '2027-03-02'), 0)
  assert.equal(fechaCorta('2027-01-09'), 'sáb 9 ene 2027')
})

test('slugs and validation messages', () => {
  assert.equal(slugificar('Cabañas Doña Ñata & Cía.'), 'cabanas-dona-nata-cia')
  const bueno = validarNegocio({ nombre: 'A', categoria: 'comida', whatsapp: '912345678', descripcion: 'x', horario: { lun: '09:00-10:00' }, secciones: [{ titulo: 'T', items: [{ nombre: 'P', precio: 100 }] }] })
  assert.deepEqual(bueno.errores, [])
  const malo = validarNegocio({ nombre: 'B', categoria: 'bar', whatsapp: '123', horario: { lun: 'mañana' }, reserva: {}, secciones: [{ titulo: 'T', items: [{ nombre: 'P', precio: '1.000' }] }] }, 'b.json')
  const todo = malo.errores.join('\n')
  for (const parte of ['categoria', 'whatsapp', 'horario', 'precio', 'noche']) assert.match(todo, new RegExp(parte))
  assert.ok(malo.errores.every(e => e.startsWith('b.json: ')))
})

test('full build: every page exists and nothing leaks "undefined"', async () => {
  const salida = fs.mkdtempSync(path.join(os.tmpdir(), 'vitrina-'))
  const r = await construir({ raiz: RAIZ, salida, url: 'https://ejemplo.github.io/guia/' })
  assert.equal(r.ok, true, r.errores.join('\n'))
  for (const p of r.paginas) {
    const html = fs.readFileSync(path.join(salida, p), 'utf8')
    assert.ok(html.startsWith('<!DOCTYPE html>'), p)
    assert.ok(!/undefined|NaN|\[object Object\]/.test(html), `${p} contains undefined/NaN`)
  }
  assert.ok(fs.existsSync(path.join(salida, 'sitemap.xml')))
  const sitemap = fs.readFileSync(path.join(salida, 'sitemap.xml'), 'utf8')
  assert.ok(!sitemap.includes('mirador'), 'demo businesses stay out of the sitemap')
  const js = fs.readFileSync(path.join(salida, 'assets', 'vitrina.js'), 'utf8')
  assert.ok(!/^export /m.test(js))
  new Function(js) // parses
  fs.rmSync(salida, { recursive: true, force: true })
})
