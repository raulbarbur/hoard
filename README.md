# Hoard

Los juegos gratis de Epic de la semana y tu biblioteca (Epic y Steam) en una sola página, con buscador, filtros y el estado de cada juego. Se actualiza sola todos los días con una GitHub Action.

Dos pestañas:

- **Juegos gratis**: los regalos de Epic Games Store, los que están ahora y los que vienen, con cuenta regresiva y la marca de si ya lo tenés o te falta reclamar.
- **Biblioteca**: todos tus juegos con su portada y sus etiquetas de Epic (género y features), con buscador, filtros y orden.

Cada juego puede llevar tu estado: pendiente, jugando, completado, abandonado, y los estados se comparten entre tus dispositivos. Todo se actualiza solo todos los días con una GitHub Action: no hay servidor propio ni cuentas.

Es HTML, CSS y JavaScript planos. No hay build ni frameworks: abrís `index.html` y funciona.

---

## 1. Publicarla en GitHub Pages

1. Creá un repo **público** (por ejemplo `hoard`).
2. Subí **el contenido** de esta carpeta (no la carpeta en sí): `index.html`, `assets/`, `data/`, `scripts/`, `.github/`, `.gitignore` y este README.
   - Desde la web: "Add file" → "Upload files", arrastrás todo y hacés commit. GitHub respeta las carpetas, incluida `.github`.
   - Con git, en esta carpeta:
     ```
     git init
     git add .
     git commit -m "Primera versión"
     git remote add origin https://github.com/TU-USUARIO/hoard.git
     git push -u origin main
     ```
3. En el repo: **Settings → Pages → Source: Deploy from a branch**, Branch `main`, carpeta `/ (root)`. Guardá.
4. En un minuto queda en `https://TU-USUARIO.github.io/hoard/`.

## 2. Darle permiso al Action para hacer commit

**Settings → Actions → General → Workflow permissions → "Read and write permissions" → Save.**

Sin eso el Action baja los datos pero no puede subirlos. Es un permiso del repo, no una clave.

## 3. Cómo se actualizan los juegos gratis

`.github/workflows/actualizar.yml` corre todos los días a las **17:15 UTC (14:15 en Argentina)**. Epic renueva los regalos a las 16:00 UTC, así que esa hora ya agarra el cambio hecho.

- Se puede correr a mano: pestaña **Actions → "Actualizar juegos gratis" → Run workflow**.
- El script es `node scripts/actualizar.mjs` (Node 18 o más nuevo). Escribe `data/games.json` y `data/games.js`.
- Después corre `node scripts/steam-a-library.mjs`, que suma tu biblioteca de Steam a `data/library.json` (ver el punto 6).
- Si el feed de Epic falla, el Action falla a propósito y **no pisa** los datos buenos que ya están.
- Para cambiar la hora, editá el `cron` del workflow. Está en UTC: Argentina es UTC−3, así que las 14:15 de acá son las 17:15 de allá.

## 4. Probarla en la compu

- Doble clic en `index.html`. Anda igual, porque los datos se cargan desde `data/games.js`.
- O servida, que es como va a estar en Pages: `python -m http.server 8000` y abrir `http://localhost:8000`.
  Servida conviene para probar la biblioteca, que se lee por `fetch`; con doble clic se usa `data/library.js`.

## 5. Las dos pestañas

**Juegos gratis**
- Buscador por nombre y descripción, chips Ahora / Próximos, filtro por precio original (aparece solo cuando el feed trae precios), filtro por biblioteca (ya lo tenés / te falta reclamar) y filtro por estado propio.
- Orden: los que terminan antes, precio original o nombre A–Z.
- Cada tarjeta: portada, AHORA / PRÓXIMO / TERMINÓ, "Termina en 23 h 27 min", precio tachado + Gratis, el estado tuyo y "Ver en Epic".
- Si Epic tiene etiquetas para ese juego, se ven como chips abajo del título (hasta tres).
- Arriba a la derecha de la portada dice **Ya lo tenés** o **Te falta reclamar**. Si todavía no cargaste la biblioteca, en lugar de eso aparece una línea que te lleva a la pestaña Biblioteca.

**Biblioteca**
- Todos los juegos de la biblioteca (la del repo o la que importaste), con su portada, sus etiquetas de Epic, buscador, filtro por estado, **filtro por género**, **filtro por plataforma** y orden (A–Z o por estado). Los filtros se combinan.
- Cada fila lleva el distintivo de su plataforma (Epic o Steam) y, si es de Steam, las horas jugadas.
- Arriba se ve el resumen: cuántos juegos hay y cuántos en cada estado.
- Si todavía no hay biblioteca, la pestaña muestra cómo armar el archivo y un botón **Importar mi biblioteca** (ver el punto 6).

## 6. La biblioteca

1. En la PC, con [Legendary](https://github.com/derrod/legendary) instalado y la cuenta de Epic logueada:
   ```
   legendary list --csv > biblioteca.csv
   ```
2. Convertirlo al formato de la página:
   ```
   node scripts/legendary-a-library.mjs biblioteca.csv
   ```
   Tarda unos minutos porque además le busca a cada juego la portada y las etiquetas en Epic (abajo está el detalle).
3. Subir al repo `data/library.json` y `data/library.js`. La página los lee sola: desde cualquier celular o PC se ve tu biblioteca, sin importar nada.

**Ojo con la privacidad:** con el plan gratis, GitHub Pages necesita el repo público, así que tu lista de juegos queda visible para cualquiera que entre al link (y es lo que permite que tus amigos usen la página). El CSV crudo no hace falta subirlo: está en `.gitignore`.

**Los estados van aparte.** Los que marcás (pendiente, jugando, completado, abandonado) se guardan en el navegador de cada dispositivo y no vuelven al archivo: si marcás algo en el celular, en la PC sigue como estaba. Para pasarlos de un dispositivo a otro, **Exportar** acá y **Importar** allá (baja un `biblioteca-epic-AAAA-MM-DD.json` con la lista, las portadas, los tags y los estados).

### Steam

`scripts/steam-a-library.mjs` suma tu biblioteca de Steam al mismo `data/library.json`. Cada juego entra con plataforma `steam`, su `appid`, la portada del CDN de Steam y las horas jugadas. Los de Epic quedan con plataforma `epic`, y un juego que está en las dos aparece una sola vez con los dos distintivos.

Necesitás dos cosas:

1. **La clave de Steam**: se saca gratis en https://steamcommunity.com/dev/apikey (con tu cuenta, el dominio puede ser cualquiera, por ejemplo `localhost`).
2. **Tu perfil**: la URL personalizada (`steamcommunity.com/id/tu-nombre` → `tu-nombre`) o tu SteamID64 (los 17 números).

Y que el perfil tenga **Detalles de juegos en público** (Steam → Perfil → Editar perfil → Privacidad). Si está privado, la API devuelve la lista vacía y el script lo avisa.

**En GitHub** (es como lo va a correr el Action): Settings → Secrets and variables → Actions → New repository secret, dos veces:
- `STEAM_API_KEY` con la clave
- `STEAM_ID` con tu vanity o tu SteamID64

Nunca van al código: la página es pública y cualquiera leería la clave.

**En tu PC**, para probar:
```
STEAM_API_KEY=xxxx STEAM_ID=tu-nombre node scripts/steam-a-library.mjs
```
Sumale `--seco` para ver qué haría sin escribir nada.

Si la clave falta, el perfil está privado o la API falla, el script avisa y termina bien: la parte de Steam queda como estaba y el resto de la corrida sigue. Los dos scripts se pueden correr en cualquier orden: cada uno toca solo su plataforma.

**Si un amigo quiere la suya:** entra a la página, pestaña Biblioteca → **Importar** → elige su `library.json`. Su lista queda guardada en su dispositivo y tiene prioridad sobre la del repo; sus estados también quedan ahí. Si quiere volver a la del repo, borra los datos del sitio en el navegador.

El ZIP trae `data/library.json` y `data/library.js` vacíos: no hacen falta para publicar (están en `.gitignore`) y la página los ignora mientras no importes nada. El script arma cada juego así (en `data/library.ejemplo.json` hay un ejemplo):

```json
{
  "juegos": [
    {
      "titulo": "Control",
      "imagen": "https://cdn2.unrealengine.com/.../Control_Store_Portrait_Promo_1280x1420.jpg",
      "etiquetas": ["ACTION", "SUPERNATURAL", "ADVENTURE"],
      "desarrollador": "Remedy Entertainment",
      "slug": "control"
    }
  ]
}
```

También acepta una lista de títulos pelados (`["Control", "Hades"]`): la comparación ignora mayúsculas, acentos y signos. Si preferís no consultar Epic, `--sin-catalogo` arma la lista solo con los títulos.

### Portadas y etiquetas: cómo las busca

El CSV de Legendary no trae ni portadas ni géneros. El script busca cada juego en el catálogo público de la tienda de Epic, en este endpoint (no hace falta cuenta ni clave):

```
https://store-content-ipv4.ak.epicgames.com/api/es-AR/content/products/<slug>
```

De ahí saca `productName`, la portada (`about.image` o la del hero) y las etiquetas (`meta.tags`, tipo `ACTION`, `OPEN_WORLD`, `ROGUE_LITE`).

El problema es el slug: el CSV trae el título, no el slug. Por eso el script prueba variantes del título convertido a slug: el título pelado, sin la edición ("Deluxe", "GOTY", "Director's Cut"), todo junto sin guiones (así está "outerwilds"), sin el subtítulo, y sin el "the" del principio. Si ninguna existe, el juego queda con las iniciales sobre un color, nunca roto.

**Qué esperar con 500 juegos:** tarda unos minutos la primera vez (hay una pausa de 300 ms entre pedidos, configurable con `--pausa`). Lo que ya resolvió queda en `data/cache-epic.json` y la próxima corrida no lo vuelve a pedir; `--reintentar` ignora ese cache para los que no encontró. Podés probar con `--limite 20` antes de correrlo entero.

**Si Epic no responde o cambia algo:** los pedidos que fallan no cortan la corrida, el juego queda con las iniciales y al final el script dice cuántos encontró y cuántos no. Un juego que ya no está en la tienda (delisted) no tiene página y queda así: es lo esperado. Algunas páginas tampoco publican etiquetas: en ese caso muestra la portada sin chips.

Las etiquetas vienen en inglés y con guiones bajos. Los nombres en castellano están en la tabla `ETIQUETAS`, arriba de `assets/app.js`; si falta una, se muestra con formato lindo igual. Para cambiar el idioma de los datos, `IDIOMA` en `scripts/epic-catalogo.mjs`.

## 7. Tus estados

Cada juego tiene un botón con el estado:

- **Pendiente**, **Jugando**, **Completado**, **Abandonado** y **Sin estado**.
- Un toque en el botón abre el menú, un toque en la opción lo aplica.
- Se guardan en el almacén compartido (ver abajo), así que lo que marcás en el celular aparece en la PC. En el navegador queda una copia para que la página abra al toque y ande sin conexión.
- Un juego que ya tenés arranca en **Pendiente**.
- Los estados se ven y se filtran en las dos pestañas.

**Agregar un estado nuevo:** sumá una línea en la lista `ESTADOS`, arriba de todo en `assets/app.js`:

```js
const ESTADOS = [
  { id: 'pendiente',  nombre: 'Pendiente',  plural: 'pendientes',  color: '#8b8bff' },
  { id: 'jugando',    nombre: 'Jugando',    plural: 'jugando',     color: '#3ddc97' },
  { id: 'completado', nombre: 'Completado', plural: 'completados', color: '#ffb020' },
  { id: 'abandonado', nombre: 'Abandonado', plural: 'abandonados', color: '#8a8a99' },
  { id: 'platinum',   nombre: 'Platino',    plural: 'platinos',    color: '#61cdff' }, // el nuevo
];
```

Aparece solo en el menú de las tarjetas, en los filtros y en el resumen de la biblioteca.
`plural` es para el resumen ("3 pendientes"); si no lo ponés, usa `nombre`.

### Los estados se comparten entre dispositivos

Los estados viven en un almacén público y gratuito ([jsonstorage.com](https://jsonstorage.com)), en el documento que está en `SINCRONIZACION`, arriba de `assets/app.js`. No hay cuenta: crear el documento es un POST y la página lo lee y lo actualiza sola. Para escribir hace falta la clave que devolvió ese POST (está en la misma constante); leer es abierto.

- Al abrir la página lee el almacén; si hay algo más nuevo que lo tuyo, lo adopta.
- Cuando cambiás un estado, espera un segundo y medio y sube todo junto (no un pedido por click).
- Si dos dispositivos cambian a la vez, gana el último cambio (por hora).
- Si el almacén no responde, la página sigue andando con lo último guardado en el navegador, avisa discreto al pie ("Sin conexión con el almacén...") y reintenta solo.
- Se guardan solo los juegos con estado distinto del inicial. El documento aguanta 100 KB, así que entran los 500 juegos con lugar de sobra.
- Si el documento no se toca durante 30 días, jsonstorage lo borra. Para que no pase, la página lo reescribe cuando ve que la última escritura tiene más de una semana: con abrirla una vez por semana alcanza.
- Si igual venciera, la página lo vuelve a crear y lo llena con la copia del navegador.
- Ojo: el documento es público. Cualquiera con la dirección puede leer los estados, y con la clave que está en el código, cambiarlos. Es el precio de que no haya cuenta.

**Exportar / importar:** en las dos pestañas, arriba de la lista.
- **Exportar** baja un `biblioteca-epic-AAAA-MM-DD.json` con tu biblioteca entera (títulos, portadas, tags) y tus estados. Sirve de respaldo, para pasar la lista a otro teléfono o después de limpiar los datos del navegador.
- **Importar** acepta ese respaldo, el `data/library.json` que genera el script, o un export viejo de solo estados. Si el archivo trae juegos, reemplaza la biblioteca de ese dispositivo (pregunta antes); si trae estados, los aplica.
- Los dos botones hacen lo mismo en las dos pestañas: la biblioteca y los estados son los mismos para toda la página.

## 8. Links filtrados

La pestaña y los filtros quedan en la dirección, así que podés guardar un link ya filtrado:

- `...?tab=biblioteca` abre la biblioteca.
- `...?mio=jugando` abre los que estás jugando.
- `...?q=dungeon&oferta=actual` busca "dungeon" entre los que están gratis ahora.
- `...?tab=biblioteca&genero=ACTION` filtra la biblioteca por un género.
- `...?tab=biblioteca&plataforma=steam` muestra solo los de Steam.

## 9. Cambiar cosas

| Qué | Dónde |
| --- | --- |
| Colores, tamaños, tipografía | variables en `:root` de `assets/estilos.css` |
| Textos de la página | `index.html` |
| Estados disponibles | `ESTADOS`, arriba en `assets/app.js` |
| Nombres de las etiquetas de Epic | `ETIQUETAS`, arriba en `assets/app.js` |
| Estado por defecto de un juego que ya tenés | `ESTADO_POR_DEFECTO` en `assets/app.js` |
| Hora de la actualización | `.github/workflows/actualizar.yml` (en UTC) |
| País, idioma y moneda | `URL_FEED`, `PAIS` e `IDIOMA` en `scripts/actualizar.mjs` |

## 10. Qué campos del feed se usan

Endpoint (verificado el 22/12/2026, responde 200):

```
https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?country=AR&locale=es-AR
```

| Campo del feed | Para qué se usa |
| --- | --- |
| `data.Catalog.searchStore.elements[]` | la lista de ofertas |
| `title` | nombre del juego |
| `description` | descripción corta (si viene igual al título, se deja vacía) |
| `id` | identifica la oferta |
| `productSlug` / `urlSlug` | arma el link a la tienda: `https://store.epicgames.com/es-AR/p/<slug>` |
| `keyImages[]` (`OfferImageTall`, `OfferImageWide`) | portada de la tarjeta |
| `price.totalPrice.originalPrice` | precio original, en centavos (se divide por 100) |
| `price.totalPrice.currencyCode` | moneda (USD) |
| `promotions.promotionalOffers[0].promotionalOffers[0].startDate` / `endDate` | ventana de la oferta actual |
| `promotions.upcomingPromotionalOffers[0].promotionalOffers[0].startDate` / `endDate` | ventana de la próxima |
| `seller.name` | vendedor |
| `tags[]` | etiquetas, si vienen (suelen venir vacías; se guardan en `etiquetas`) |

Los juegos sin ventana de oferta se descartan. `estado` en el JSON es el que traía el feed, pero **la página calcula el estado con las fechas**, así que un dato viejo igual muestra bien "Terminó" o "Empieza en".

Este endpoint **no es una API oficial** de Epic. Si algún día deja de responder, hay que buscar el nuevo y cambiar `URL_FEED` en `scripts/actualizar.mjs`.

## 11. Estructura

```
index.html                        la página (las dos pestañas)
assets/estilos.css                todo el diseño
assets/app.js                     la lógica (pestañas, estados, filtros, exportar/importar)
data/games.json                   datos generados (no editar a mano)
data/games.js                     lo mismo, para que ande con file://
data/library.json                 tu biblioteca (viene vacía; la genera el script)
data/library.js                   lo mismo, para file://
data/library.ejemplo.json         ejemplo del formato
scripts/actualizar.mjs            baja el feed de Epic (y le busca etiquetas)
scripts/epic-catalogo.mjs         busca portada y etiquetas en el catálogo de Epic
scripts/legendary-a-library.mjs   convierte el CSV de Legendary (Epic)
scripts/steam-a-library.mjs       suma la biblioteca de Steam
scripts/biblioteca.mjs            lo que comparten los dos scripts (mezclar y escribir)
data/cache-epic.json              lo que ya se buscó (se crea solo)
.github/workflows/actualizar.yml  la actualización diaria
.gitignore                        deja afuera el CSV crudo y el cache de Epic
```

## 12. Notas

- Las fechas se guardan en UTC y se muestran en hora local.
- Los precios son los que publica Epic para Argentina, en dólares.
- No hay cuentas ni backend propio: la página lee los datos del repo, guarda tu copia de la biblioteca en el navegador y comparte los estados por el almacén público.
- `data/library.json` se publica junto con la página: es tu lista de juegos, y es lo que permite verla desde cualquier lado. Los estados no se publican.
- Las portadas y etiquetas salen del catálogo público de la tienda de Epic. Las imágenes se muestran desde su CDN: no se copian al repo.
