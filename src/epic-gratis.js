/* ==========================================================================
   Hoard - normalizar el feed de juegos gratis de Epic
   Puro: no toca la red ni el disco. Por eso se puede testear sin conexion.
   Lo usan scripts/actualizar-gratis.mjs y los tests.
   ========================================================================== */

// El feed publico de la tienda. No es una API oficial: si algun dia deja de
// andar, hay que buscar el endpoint nuevo y cambiar solo esta linea.
export const URL_FEED =
  'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?country=AR&locale=es-AR';

export const IDIOMA = 'es-AR';

// Las portadas vienen en varios tamanos y formas. Preferimos la vertical
// (OfferImageTall) y vamos cayendo a las otras si falta.
export const TIPOS_IMAGEN = ['OfferImageTall', 'Thumbnail', 'OfferImageWide', 'DieselStoreFrontWide'];
export const TIPOS_IMAGEN_ANCHA = ['OfferImageWide', 'DieselStoreFrontWide'];

/** Primera imagen del tipo que buscamos, en el orden en que las pedimos. */
export function buscarImagen(keyImages, tipos) {
  for (const tipo of tipos) {
    const encontrada = (keyImages || []).find((imagen) => imagen.type === tipo && imagen.url);
    if (encontrada) return encontrada.url;
  }
  return null;
}

/**
 * Arma el objeto de un juego a partir de un elemento del feed.
 * Devuelve null si el elemento no es un regalo (no tiene ventana de oferta).
 *
 * Forma del resultado (la misma que ya usa data/games.json):
 *   id, titulo, descripcion, estado ('actual' | 'proximo'), desde, hasta,
 *   precioOriginal, moneda, imagen, imagenAncha, tienda, vendedor, etiquetas
 */
export function mapear(elemento) {
  const promociones = elemento.promotions || {};
  const actual = promociones.promotionalOffers?.[0]?.promotionalOffers?.[0] || null;
  const proxima = promociones.upcomingPromotionalOffers?.[0]?.promotionalOffers?.[0] || null;

  // Sin ventana de oferta no es un regalo: lo salteamos.
  if (!actual && !proxima) return null;

  const ventana = actual || proxima;
  const precio = elemento.price?.totalPrice || {};
  const precioOriginal = typeof precio.originalPrice === 'number' ? precio.originalPrice / 100 : 0;

  // El slug de la tienda cambia de lugar segun el tipo de oferta.
  const slug =
    typeof elemento.productSlug === 'string' && elemento.productSlug
      ? elemento.productSlug
      : typeof elemento.urlSlug === 'string'
        ? elemento.urlSlug
        : null;

  const descripcion =
    elemento.description && elemento.description !== elemento.title ? elemento.description : '';

  return {
    id: elemento.id || null,
    titulo: elemento.title || 'Sin titulo',
    descripcion,
    estado: actual ? 'actual' : 'proximo',
    desde: ventana.startDate || null,
    hasta: ventana.endDate || null,
    precioOriginal,
    moneda: precio.currencyCode || 'USD',
    imagen: buscarImagen(elemento.keyImages, TIPOS_IMAGEN),
    imagenAncha: buscarImagen(elemento.keyImages, TIPOS_IMAGEN_ANCHA),
    tienda: slug ? `https://store.epicgames.com/${IDIOMA}/p/${slug}` : null,
    vendedor: elemento.seller?.name || '',
    etiquetas: (elemento.tags || []).map((etiqueta) => etiqueta.name || etiqueta).filter(Boolean),
  };
}

/** Todos los juegos que sirven, en el orden del feed. */
export function mapearTodos(elementos) {
  return (elementos || []).map(mapear).filter(Boolean);
}

/**
 * Los que estan ahora primero (terminan antes), despues los que vienen.
 * Dentro de cada grupo, por fecha: los que terminan/empiezan antes van arriba.
 */
export function ordenar(a, b) {
  if (a.estado !== b.estado) return a.estado === 'actual' ? -1 : 1;
  const fechaA = a.estado === 'actual' ? a.hasta : a.desde;
  const fechaB = b.estado === 'actual' ? b.hasta : b.desde;
  const tA = fechaA ? Date.parse(fechaA) : Number.MAX_SAFE_INTEGER;
  const tB = fechaB ? Date.parse(fechaB) : Number.MAX_SAFE_INTEGER;
  return tA - tB;
}

/** Arma el paquete completo que se escribe en data/. */
export function armarDatos(feed, ahora = new Date()) {
  const elementos = feed?.data?.Catalog?.searchStore?.elements || [];
  const juegos = mapearTodos(elementos).sort(ordenar);
  return {
    generado: ahora.toISOString(),
    origen: 'store-site-backend freeGamesPromotions',
    total: juegos.length,
    juegos,
  };
}
