# Kit de ventas: Vitrina en Quillón

Customer-facing text is in Spanish; the notes for you are in English.

**Use "usted"** with owners you don't know, especially older ones. Switch to "tú" only if they do. Keep sentences short. Show the demo on your phone before you explain anything: the demo sells, words don't.

---

## 1. La presentación (30 segundos, en el local)

> Buenas, ¿cómo está? Me llamo ___. Vivo aquí en Quillón y hago páginas para negocios del pueblo. Mire, le muestro una en el celular (show the Picada or Cabañas example). La gente ve los precios, el horario, si está abierto, y le escribe directo por WhatsApp. El pedido le llega con el total ya sumado. Además sale en la Guía Quillón, que es donde los turistas de la laguna buscan dónde comer y dormir. ¿Le hago una igual para su negocio?

If they're busy: *"No le quito más tiempo. ¿Le puedo mandar el ejemplo por WhatsApp?"* Get the number, then leave.

## 2. Tres preguntas para escuchar (no vender todavía)

1. *¿Cómo le llegan hoy los clientes nuevos? ¿Por recomendación, por Facebook, por Google?*
2. *¿Cuántas veces al día le preguntan por WhatsApp el precio o el horario?* (Every one of those questions is time the page saves them.)
3. *En verano, cuando llega gente a la laguna, ¿cómo lo encuentran a usted?*

Write the answers in `prospectos.csv` (column `notas`). After 30 visits, these answers tell you which plan and which words work.

## 3. Mensajes de WhatsApp

**After a visit (same day):**
> Hola, soy ___, el de las páginas para negocios. Como le conté, este es un ejemplo de cómo se vería la suya: [enlace del ejemplo]. Si me manda 3 fotos, sus precios y su horario, en 2 días le muestro la suya funcionando. Sin compromiso.

**Follow-up (3 days later, only once):**
> Hola, ¿pudo ver el ejemplo? Si quiere, paso mañana 10 minutos y le muestro cómo quedaría con sus fotos.

**Cabañas, October or November (before the season):**
> Hola, se viene la temporada de la laguna. Estoy armando la Guía Quillón con las cabañas de la zona: el turista elige fechas, ve el valor por noche y le escribe a usted por WhatsApp con todo calculado. ¿Quiere aparecer? Le muestro un ejemplo: [enlace].

**Monthly check-in with each client:**
> Hola, ¿cómo va todo? ¿Cambió algún precio u horario este mes? Me manda los cambios y los actualizo hoy mismo.

## 4. Objeciones y respuestas

| They say | You answer |
|---|---|
| "No tengo plata." | *"Parte en $39.990 y después $9.990 al mes, menos que una carga de gas. Si no le sirve, lo deja cuando quiera."* If they have inicio de actividades: *"Sercotec abre cada año el Kit Digital, $1.200.000 para esto. Le ayudo gratis a postular."* Then use [guia-postulacion.md](guia-postulacion.md). |
| "Ya tengo Facebook." | *"Siga usándolo. La página no lo reemplaza: junta en un enlace sus precios, horario, ubicación y WhatsApp, y se abre rápido aunque haya poca señal. Ese enlace lo pone en su Facebook y en Google Maps."* |
| "Mi sobrino me lo hace." | *"¡Bien! La diferencia es que yo lo mantengo todos los meses: cuando cambian los precios me manda un WhatsApp y lo cambio el mismo día. Y sale en la guía."* |
| "No sé de computación." | *"No necesita. Usted me manda fotos y precios por WhatsApp y yo hago todo."* |
| "¿Y si no funciona?" | *"Le muestro la página terminada antes de que pague. Si no le gusta, no paga. Y no hay contrato de permanencia."* |
| "Lo voy a pensar." | *"Claro. ¿Le parece que le arme la página de prueba igual, y la ve tranquilo?"* (A finished page they can see is the strongest close.) |

## 5. Cerrar y qué pedir (ficha del cliente)

When they say yes, collect all of this in one WhatsApp conversation:

- [ ] Nombre del negocio exactamente como lo quiere escrito
- [ ] Qué vende, en una frase (para el "lema")
- [ ] 3 a 6 fotos horizontales con buena luz (fachada, productos, interior)
- [ ] Lista de productos o servicios con precio (or "consultar")
- [ ] Horario de cada día; si cierra a mediodía; si abre de noche
- [ ] Número de WhatsApp que atiende, y teléfono fijo si tiene
- [ ] Dirección o sector, y si sale bien en Google Maps
- [ ] Formas de pago (efectivo, transferencia, tarjeta)
- [ ] ¿Despacho? ¿Costo y zona? (picadas y almacenes)
- [ ] ¿Mínimo de noches, abono, mascotas? (cabañas)
- [ ] Instagram o Facebook
- [ ] Correo de Google del dueño (para dejar la ficha de Maps a su nombre)
- [ ] Plan elegido y forma de pago

Then run `npm run nuevo -- "Nombre" categoria`, fill in the file, build, and send them the preview link.

## 6. Después de la venta

- Deliver the laminated QR poster in person within a week. It's your best ad in town: other owners see it.
- Put their page link on their Google Maps listing and in their Instagram bio.
- Send the monthly check-in (section 3). Clients who never hear from you cancel.
- After the first month, ask: *"¿Conoce a otro negocio al que le sirva?"* Referrals in a small town work better than anything else.

## 7. Seguimiento: `prospectos.csv`

Open it in Google Sheets or LibreOffice. One row per business. Columns:

- `prioridad`: A = no website and no hours on Maps; B = some presence; C = already well set up
- `estado`: por visitar → visitado → demo enviada → piloto → cliente → no interesado
- `proxima_accion` and `fecha`: what you do next and when. Check this column every morning.
