# Hoard

Tus juegos gratis y tu biblioteca. Página estática, sin servidor, publicada en GitHub Pages.

Repo `hoard`, URL `raulbarbur.github.io/hoard`.

## Qué hace

- **Juegos gratis**: los regalos de Epic Games Store de esta semana y los que vienen, con portada, fechas y precio original, marcando cuáles ya tenés.
- **Biblioteca**: los juegos de Epic y de Steam en una sola lista, con buscador, filtros y el estado de cada uno (pendiente, jugando, completado, abandonado).
- Se actualiza sola todos los días con una GitHub Action.

## Qué no hace

- No inicia sesión en Epic ni en Steam, y no reclama juegos por vos: te lleva a la tienda.
- No tiene backend, base de datos ni cuentas.
- No manda notificaciones.
- No usa frameworks ni build: HTML, CSS y JavaScript sueltos, sin dependencias.

## Decisiones ya tomadas

| Decisión | Qué implica |
| --- | --- |
| Epic y Steam fusionados | Una sola lista con filtro de plataforma; Steam aporta las horas jugadas |
| Estados sincronizados entre dispositivos | El estado de cada juego viaja entre el celular y la PC |
| Página pública en GitHub Pages | Repo público, rama `main`, raíz. La lista de la biblioteca no se publica |
| Action diaria | Corre a las 17:15 UTC (14:15 en Argentina) y commitea los datos |
| Nombre y tagline | Hoard, "Tus juegos gratis y tu biblioteca" |
| Sin dependencias | Solo Node 22, para los scripts y para los tests |

## El método

Las cinco reglas que se aplican en este repo:

1. **Un test que falla antes de cada feature.** El test define qué es "terminado".
2. **Arreglá el entorno, no el prompt.** Si algo sale mal dos veces, se agrega un test, una regla o un doc. El prompt no persiste; la regla sí.
3. **Las restricciones multiplican.** Un CI que corre los tests en cada push encuentra más que mil líneas de instrucciones.
4. **El repo es la única fuente de verdad.** Las decisiones viven acá, no en un chat.
5. **Que el agente te desafíe.** Antes de implementar, que busque las fallas del plan.

## Rodajas

Cada rodaja funciona de punta a punta y se puede ver.

### Rodaja 1: los juegos gratis de la semana (esta entrega)

Del fetch a la pantalla: el script baja el feed de Epic, lo normaliza, escribe `data/gratis-rodaja1.json`, y `rodaja-1.html` dibuja las tarjetas.

Terminado cuando:

- `npm test` pasa en verde.
- `node scripts/actualizar-gratis.mjs` escribe el archivo con los juegos de la semana.
- `rodaja-1.html` muestra los actuales y los que vienen, con portada, fechas y precio original.
- Un juego que está en tu biblioteca aparece marcado como "Ya lo tenés".
- Sin dependencias nuevas.

Archivos: `src/epic-gratis.js` (normaliza el feed), `src/vista-gratis.js` (dibuja), `src/biblioteca.js` (quién está en tu lista), `scripts/actualizar-gratis.mjs`, `data/gratis-rodaja1.json`, `rodaja-1.html`, `test/`.

### Rodaja 2: importar tu biblioteca en el dispositivo

El botón para cargar `library.json` una vez en cada equipo, y la biblioteca guardada en el dispositivo.

Terminado cuando: importás el archivo y los juegos gratis que ya tenés aparecen marcados; el test cubre importar, reimportar y un archivo roto; el archivo no se sube al repo.

### Rodaja 3: estados

Pendiente, jugando, completado, abandonado, guardados en el dispositivo.

Terminado cuando: cambiás el estado de un juego, recargás y sigue ahí; el test cubre el guardado y la lectura.

### Rodaja 4: sincronización

Los estados viajan entre dispositivos.

Terminado cuando: marcás un juego en un equipo y aparece marcado en el otro; el test cubre el caso de dos cambios a la vez.

### Rodaja 5: pestaña biblioteca

La lista completa con buscador, filtro por estado, filtro por género, filtro por plataforma y orden.

Terminado cuando: los filtros se combinan, el buscador ignora acentos y mayúsculas, y cada filtro tiene su test.

### Rodaja 6: publicado

La Action diaria corriendo sobre el repo y la página en Pages.

Terminado cuando: la Action corre en verde, commitea los datos, y `raulbarbur.github.io/hoard` muestra los juegos de la semana sin intervención.

## Lo que no pude leer

Este kit se armó sin acceso al `hoard.zip` del 22/12. Lo que ya existe y no está acá: `index.html`, `assets/app.js`, `assets/estilos.css`, `scripts/actualizar.mjs`, `scripts/epic-catalogo.mjs`, `scripts/biblioteca.mjs`, `scripts/legendary-a-library.mjs`, `scripts/steam-a-library.mjs`, `data/games.json`, `data/games.js` y `.github/workflows/actualizar.yml`.

Por eso la rodaja 1 corre en `rodaja-1.html`, aparte de `index.html`: no pisa nada. Cuando se integre, la página pasa a ser `index.html`, `rodaja-1.html` se borra, y `src/epic-gratis.js` reemplaza la copia de `mapear()` que hoy vive adentro de `scripts/actualizar.mjs`.

El formato de los datos sí es el real: los campos de `data/gratis-rodaja1.json` son los mismos que ya usa `data/games.json`.
