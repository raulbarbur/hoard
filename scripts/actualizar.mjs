#!/usr/bin/env node
/**
 * Baja los juegos gratis de Epic y escribe los datos de la página.
 *
 * Uso:  node scripts/actualizar.mjs
 *
 * Escribe dos archivos con el mismo contenido:
 *   data/games.json  (para leer el JSON a mano)
 *   data/games.js    (window.JUEGOS_EPIC = ...; lo que carga la página, y
 *                     funciona abriendo index.html con doble clic)
 *
 * Sin dependencias: usa fetch y fs, que vienen con Node 18 o más nuevo.
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buscarPorSlug, buscarPorTitulo } from './epic-catalogo.mjs';

// ---------------------------------------------------------------------------
// El feed de Epic (no es una API oficial: si algún día deja de andar, hay que
// buscar el endpoint nuevo y cambiar esta línea)
// ---------------------------------------------------------------------------
const URL_FEED = 'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?country=AR&locale=es-AR';
const PAIS = 'AR';
const IDIOMA = 'es-AR';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Un slug válido para la URL de la tienda (letras, números y guiones). */
function limpiarSlug(valor) {
  if (typeof valor !== 'string') return null;
  const limpio = valor.trim();
  return /^[a-z0-9][a-z0-9-]*$/i.test(limpio) ? limpio : null;
}

/** Primera imagen del tipo que buscamos, en el orden en que las pedimos. */
function buscarImagen(keyImages, tipos) {
  for (const tipo of tipos) {
    const encontrada = (keyImages || []).find((imagen) => imagen.type === tipo && imagen.url);
    if (encontrada) return encontrada.url;
  }
  return null;
}

/** Arma el objeto de un juego a partir de un elemento del feed. Devuelve null si no sirve. */
function mapear(elemento) {
  const promociones = elemento.promotions || {};
  const actual = promociones.promotionalOffers?.[0]?.promotionalOffers?.[0] || null;
  const proxima = promociones.upcomingPromotionalOffers?.[0]?.promotionalOffers?.[0] || null;

  // Sin ventana de oferta no es un regalo: lo salteamos
  if (!actual && !proxima) return null;

  const ventana = actual || proxima;
  const precio = elemento.price?.totalPrice || {};
  const precioOriginal = typeof precio.originalPrice === 'number' ? precio.originalPrice / 100 : 0;

  // A veces Epic manda productSlug como el texto "[]": lo descartamos y usamos urlSlug
  const slug = limpiarSlug(elemento.productSlug) || limpiarSlug(elemento.urlSlug);

  const descripcion = (elemento.description && elemento.description !== elemento.title)
    ? elemento.description
    : '';

  return {
    id: elemento.id || null,
    titulo: elemento.title || 'Sin título',
    descripcion,
    estado: actual ? 'actual' : 'proximo',
    desde: ventana.startDate || null,
    hasta: ventana.endDate || null,
    precioOriginal,
    moneda: precio.currencyCode || 'USD',
    imagen: buscarImagen(elemento.keyImages, ['OfferImageTall', 'Thumbnail', 'OfferImageWide', 'DieselStoreFrontWide']),
    imagenAncha: buscarImagen(elemento.keyImages, ['OfferImageWide', 'DieselStoreFrontWide']),
    tienda: slug ? `https://store.epicgames.com/${IDIOMA}/p/${slug}` : null,
    slug: slug || '',
    vendedor: elemento.seller?.name || '',
    desarrollador: '',
    etiquetas: (elemento.tags || []).map((etiqueta) => etiqueta.name || etiqueta).filter(Boolean),
  };
}

/** Los que están ahora primero (terminan antes), después los que vienen. */
function ordenar(a, b) {
  const peso = { actual: 0, proximo: 1 };
  if (peso[a.estado] !== peso[b.estado]) return peso[a.estado] - peso[b.estado];
  const fechaA = Date.parse(a.estado === 'actual' ? a.hasta : a.desde) || 0;
  const fechaB = Date.parse(b.estado === 'actual' ? b.hasta : b.desde) || 0;
  return fechaA - fechaB;
}

// ---------------------------------------------------------------------------
// Principal
// ---------------------------------------------------------------------------
async function principal() {
  console.log(`Bajando ${URL_FEED}`);
  const respuesta = await fetch(URL_FEED, {
    headers: {
      'accept': 'application/json',
      'user-agent': 'epic-gratis/1.0 (pagina personal)',
    },
    signal: AbortSignal.timeout(30000),
  });

  if (!respuesta.ok) {
    throw new Error(`El feed respondió HTTP ${respuesta.status}`);
  }

  const datos = await respuesta.json();
  const elementos = datos?.data?.Catalog?.searchStore?.elements;
  if (!Array.isArray(elementos)) {
    throw new Error('El feed no tiene la forma esperada (falta data.Catalog.searchStore.elements)');
  }

  const juegos = elementos.map(mapear).filter(Boolean).sort(ordenar);

  // El feed de Epic manda las etiquetas vacías casi siempre. Las buscamos en el
  // catálogo de la tienda; si algo falla seguimos igual, sin cortar la corrida.
  for (const juego of juegos) {
    if (juego.etiquetas.length) continue;
    try {
      const producto = (juego.slug && await buscarPorSlug(juego.slug))
        || await buscarPorTitulo(juego.titulo);
      if (!producto) continue;
      juego.etiquetas = producto.etiquetas;
      juego.desarrollador = producto.desarrollador || '';
      if (!juego.imagen && producto.imagen) juego.imagen = producto.imagen;
    } catch (error) {
      console.warn(`  (sin datos de catálogo para ${juego.titulo}: ${error.message})`);
    }
  }

  const salida = {
    actualizado: new Date().toISOString(),
    fuente: URL_FEED,
    pais: PAIS,
    juegos,
  };

  const carpetaDatos = join(RAIZ, 'data');
  await mkdir(carpetaDatos, { recursive: true });

  const json = `${JSON.stringify(salida, null, 2)}\n`;
  await writeFile(join(carpetaDatos, 'games.json'), json, 'utf8');
  await writeFile(
    join(carpetaDatos, 'games.js'),
    `// Generado por scripts/actualizar.mjs — no lo edites a mano.\nwindow.JUEGOS_EPIC = ${JSON.stringify(salida, null, 2)};\n`,
    'utf8',
  );

  console.log(`Listo: ${juegos.length} juego(s) en data/games.json y data/games.js`);
  for (const juego of juegos) {
    const cuando = juego.estado === 'actual'
      ? `hasta ${juego.hasta}`
      : `desde ${juego.desde}`;
    console.log(`  - [${juego.estado}] ${juego.titulo} (${cuando})`);
  }
}

principal().catch((error) => {
  console.error(`No se pudo actualizar: ${error.message}`);
  process.exit(1); // que falle el Action y no pise los datos buenos
});
