# Vitrina: how to run it

Vitrina turns one small data file per business into a fast mobile page, a printable QR poster, and a listing in the town guide. There's no server, no database and no monthly hosting cost.

```
vitrina/
  data/site.json            the guide's name, your contact, plans and prices, FAQ
  data/negocios/*.json      one file per business (files starting with _ are ignored)
  data/fotos/<slug>/        photos for that business
  build.mjs                 builds everything into dist/
  nuevo.mjs                 creates a new business file from the template
  servir.mjs                local preview server
  lib/                      hours and "open now" logic, checks, the landscape drawing
  assets/                   stylesheet and browser script
  test/run-tests.mjs        tests (npm test)
  deploy/publicar.yml       GitHub Actions workflow to publish for free
```

## One-time setup

1. Install **Node.js 22 LTS** from nodejs.org and **Git** from git-scm.com.
2. In a terminal, from this folder: `npm install`

## Everyday commands

| Command | What it does |
|---|---|
| `npm run nuevo -- "Cabañas El Peumo" alojamiento` | Creates `data/negocios/cabanas-el-peumo.json` and its photo folder |
| `npm run build` | Checks every file and builds the site into `dist/`. Errors say which file and what to fix, in Spanish |
| `npm run ver` | Preview at http://localhost:8080 (on your phone too, at your laptop's IP on the same Wi-Fi) |
| `npm test` | Runs the tests |

Categories: `alojamiento`, `comida`, `campo` (wineries and farm products), `comercio`, `servicios`.

## The business file

| Field | Example | Notes |
|---|---|---|
| `nombre` | `"Picada La Vertiente"` | Required |
| `slug` | `"picada-la-vertiente"` | The page address. Made from the name if missing. **Don't change it after printing the QR** |
| `categoria` | `"comida"` | Required |
| `lema` | `"Cazuela, porotos y empanadas de horno"` | One line under the name |
| `descripcion` | two or three sentences | Under 600 characters |
| `whatsapp` | `"+56 9 1234 5678"` | Chilean mobile. `"demo"` uses your own number from site.json |
| `telefono` | `"+56 42 123 4567"` | Optional; shows a Call button |
| `direccion`, `mapa` | `"Calle 123"`, a Google Maps link | Without `mapa`, "Cómo llegar" searches the name and address |
| `color` | `"#b5502b"` | The business's accent colour |
| `destacado` | `true` | Listed first in the guide (the summer "featured" spot) |
| `horario` | see below | Shows "Abierto · cierra 19:00" in Chile time |
| `horarioNota` | `"Llegada desde las 15:00"` | Optional |
| `secciones` | `[{ "titulo": "Empanadas", "items": [ { "nombre": "Pino", "precio": 2200 } ] }]` | `precio` is a whole number with no dots; `null` shows "Consultar". Optional on items: `detalle`, `unidad` (`"kg"`, `"persona"`, `"noche"`), `capacidad` |
| `pedido` | `{ "despacho": "Despacho en el centro: $1.500" }` | Adds + / − buttons and the cart that sends the order to WhatsApp. Leave `despacho` empty for pick-up only |
| `reserva` | `{ "minNoches": 2, "nota": "Abono 50%" }` | Adds the booking form. Needs items with `"unidad": "noche"` |
| `pagos` | `["Efectivo", "Transferencia", "Tarjeta"]` | |
| `instagram`, `facebook` | full links | |
| `fotos` | `["portada.jpg", "interior.jpg"]` | Files in `data/fotos/<slug>/`. The first is the banner; the rest form a gallery. With no photos, the page shows the valley illustration |
| `actualizado` | `"10 de diciembre de 2026"` | Shown under the hours, which builds trust |
| `publicado` | `false` | Hides the business without deleting it (for example, if they stop paying) |

**Hours, written the way you'd say them:**

```json
"horario": {
  "lun-vie": "09:00-13:30, 15:00-19:00",
  "sab": "10:00-14:00",
  "dom": "cerrado"
}
```

Other forms that work: `"lunes a viernes"`, `"sab,dom"`, `"todos": "24h"`, and hours past midnight such as `"vie,sab": "19:00-02:00"`.

**Wine:** for wineries, keep `pedido` off. Selling alcohol at a distance needs SAG registration and an alcohol patente; the build warns you if you turn it on.

## Photos

- Landscape, good light, phone camera is fine.
- Shrink each to **under 400 KB** at https://squoosh.app (WebP or JPEG, about 1600 px wide). Visitors at the lagoon often have a weak signal.
- File names without spaces or accents: `portada.jpg`, not `Foto Fachada 1.JPG`.

## Publish it online for free (GitHub Pages)

1. On github.com create a **new public repository**, for example `guia-quillon`.
2. Copy **everything inside this `vitrina/` folder** into it, except `node_modules/` and `dist/`.
3. Move `deploy/publicar.yml` to `.github/workflows/publicar.yml`.
4. Push. Then in the repository, open **Settings → Pages** and set **Source: GitHub Actions**.
5. The first run publishes to `https://YOUR-USER.github.io/guia-quillon/`. Put that address in `data/site.json` as `"url"` (with the final `/`) and push again, so the QR codes and sitemap point to the real address.
6. Every later push rebuilds and republishes automatically. If a file has an error, the build fails and the old site stays online.

## Your own .cl domain (optional, about US$11.5 a year)

1. Check that the name is free and register it at nic.cl (for example `guiaquillon.cl`).
2. NIC Chile asks for name servers. A free option is a Cloudflare account: add the domain there and copy Cloudflare's two name servers into NIC Chile.
3. In Cloudflare, add the DNS records from GitHub's guide "Managing a custom domain for your GitHub Pages site". In the repository, open **Settings → Pages → Custom domain**, enter the domain, and tick **Enforce HTTPS**.
4. Change `"url"` in site.json to `https://guiaquillon.cl/` and push. GitHub redirects the old github.io address, so posters you already printed keep working. Even so, buy the domain before printing many posters.

## Google Maps listing for each client

1. Sit with the owner and open business.google.com on **their** phone, signed in to **their** Google account.
2. Search the business. If it exists, claim it; if not, create it with the same name, category, address, phone and hours as the page.
3. Put the page address in the **Website** field.
4. Google verifies the owner, often by a short video or a postcard. Help them through it.
5. Add 3 to 5 photos. The listing belongs to the owner, not to you; that's what the agreement promises.

## Printing the QR poster

Open `https://your-address/<slug>/qr.html`, then use the browser's Print menu, A5 or letter size. A yellow notice on screen (it doesn't print) warns you if `url` in site.json is still empty. Laminate the poster.

## Monthly routine (about 1 hour for 20 clients)

1. Send each client the check-in message from the sales kit.
2. Update prices, hours and `actualizado` in their files.
3. `npm run build` and `npm test`, then push.
4. Set `"publicado": false` for anyone who has stopped paying for 30 days.

## A guide for another commune

Copy this whole folder into a new repository. Change `nombre`, `bajada` and `aviso` in `data/site.json`, delete the example businesses, and add the new ones. The landscape works for any town in the valley.
