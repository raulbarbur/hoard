/* ==========================================================================
   Hoard - dibujar la lista de juegos gratis
   Devuelve HTML como texto: no toca el DOM, asi se testea en Node.
   ========================================================================== */

import { claveTitulo } from './biblioteca.js';

const ZONA = 'America/Argentina/Buenos_Aires';

/** Escapa lo que viene del feed: un titulo nunca debe poder meter HTML. */
export function escapar(texto) {
  return (texto === null || texto === undefined ? '' : String(texto))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** "2026-12-30T17:00:00.000Z" -> "30/12 14:00" (hora de Argentina, siempre). */
export function fechaCorta(iso) {
  if (!iso) return '';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: ZONA,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(t));
  const valor = (tipo) => (partes.find((p) => p.type === tipo) || {}).value || '';
  return `${valor('day')}/${valor('month')} ${valor('hour')}:${valor('minute')}`;
}

/** El texto de la ventana: cuando empieza o cuando termina. */
export function textoVentana(juego) {
  if (juego.estado === 'actual') {
    return juego.hasta ? `Gratis hasta el ${fechaCorta(juego.hasta)}` : 'Gratis ahora';
  }
  return juego.desde ? `Desde el ${fechaCorta(juego.desde)}` : 'Proximamente';
}

/** El precio original, para que se vea cuanto te ahorras. */
export function textoPrecio(juego) {
  if (!juego.precioOriginal) return 'Gratis';
  const moneda = juego.moneda === 'ARS' ? '$' : 'US$';
  const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(
    juego.precioOriginal,
  );
  return `${moneda} ${numero}`;
}

/**
 * Una tarjeta. `tenidos` es el Set de claves de la biblioteca (ver biblioteca.js).
 * Devuelve HTML listo para meter en el contenedor.
 */
export function tarjeta(juego, { tenidos = new Set() } = {}) {
  const loTenes = tenidos.has(claveTitulo(juego.titulo));
  const portada = juego.imagen || juego.imagenAncha || '';
  const clases = ['tarjeta', juego.estado === 'proximo' ? 'tarjeta--proxima' : '']
    .filter(Boolean)
    .join(' ');

  return [
    `<article class="${clases}" data-id="${escapar(juego.id)}">`,
    portada
      ? `<img class="tarjeta__portada" src="${escapar(portada)}" alt="" loading="lazy" width="300" height="400">`
      : '<div class="tarjeta__portada tarjeta__portada--vacia" aria-hidden="true"></div>',
    '<div class="tarjeta__cuerpo">',
    `<h2 class="tarjeta__titulo">${escapar(juego.titulo)}</h2>`,
    `<p class="tarjeta__cuando">${escapar(textoVentana(juego))}</p>`,
    '<p class="tarjeta__pie">',
    juego.precioOriginal
      ? `<span class="precio">${escapar(textoPrecio(juego))}</span>`
      : '<span class="precio precio--gratis">Gratis</span>',
    loTenes ? '<span class="marca marca--tenes">Ya lo tenes</span>' : '<span class="marca">Para reclamar</span>',
    '</p>',
    juego.tienda
      ? `<a class="tarjeta__link" href="${escapar(juego.tienda)}" target="_blank" rel="noopener">Ver en Epic</a>`
      : '',
    '</div>',
    '</article>',
  ]
    .filter(Boolean)
    .join('');
}

/** Todas las tarjetas, en orden. */
export function lista(juegos, { tenidos = new Set() } = {}) {
  return (juegos || []).map((juego) => tarjeta(juego, { tenidos })).join('');
}

/** La linea de arriba: cuantos hay ahora, cuantos vienen y de cuando son los datos. */
export function resumen(juegos, generado) {
  const actuales = (juegos || []).filter((j) => j.estado === 'actual').length;
  const proximos = (juegos || []).filter((j) => j.estado === 'proximo').length;
  const partes = [`${actuales} gratis ahora`];
  if (proximos) partes.push(`${proximos} por venir`);
  if (generado) partes.push(`datos del ${fechaCorta(generado)}`);
  return partes.join(' · ');
}
