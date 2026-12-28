#!/usr/bin/env node
/**
 * Busca juegos en el catálogo público de la tienda de Epic y devuelve
 * portada, etiquetas y estudio.
 *
 * Cómo funciona: la tienda tiene una página JSON por juego en
 *   https://store-content-ipv4.ak.epicgames.com/api/es-AR/content/products/<slug>
 * Esa página trae el nombre, la portada y las etiquetas (género, features).
 * El problema es que hay que saber el slug, y el CSV de Legendary solo trae
 * el título. Por eso probamos variantes del título convertido a slug.
 *
 * Este archivo lo usan scripts/legendary-a-library.mjs (para tu biblioteca)
 * y scripts/actualizar.mjs (para los juegos gratis de la semana).
 */

import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://store-content-ipv4.ak.epicgames.com/api';
const IDIOMA = 'es-AR';           // cambiá a "en-US" si querés los nombres en inglés
const PAUSA_POR_DEFECTO = 300;    // ms entre pedidos, para no abusar del servidor
const TIEMPO_LIMITE = 15000;      // ms por pedido

const dormir = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

/** "Marvel's Guardians of the Galaxy" → "marvels-guardians-of-the-galaxy" */
export function aSlug(texto) {
  return (texto || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Clave para el cache y para comparar títulos. */
export function claveTitulo(texto) {
  return (texto || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Los slugs posibles para un título, en orden de probabilidad.
 * Muchas páginas de Epic no son el título pelado: le sobra la edición,
 * el subtítulo, o va todo junto sin guiones (outerwilds).
 */
export function variantesDeSlug(titulo) {
  const base = aSlug(titulo);
  if (!base) return [];

  const sinEdicion = base
    .replace(/-(deluxe|ultimate|standard|definitive|complete|gold|enhanced|goty|game-of-the-year|directors-cut|remastered|legendary|premium)(-edition)?$/g, '')
    .replace(/-edition$/g, '');

  const sinSubtitulo = base.split('-').slice(0, 4).join('-');

  const lista = [
    base,
    sinEdicion,
    base.replace(/-/g, ''),        // outerwilds
    sinEdicion.replace(/-/g, ''),
    sinSubtitulo,
    base.replace(/^the-/, ''),     // the-witcher-3 → witcher-3
  ];

  return [...new Set(lista)].filter((slug) => slug && slug.length > 1);
}

/** Compara dos títulos para no quedarnos con una página que no es. */
function pareceElMismo(tituloBuscado, tituloEncontrado) {
  const a = claveTitulo(tituloBuscado);
  const b = claveTitulo(tituloEncontrado);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;

  const palabras = (texto) => new Set(texto.split(' ').filter((p) => p.length >= 4));
  const buscadas = palabras(a);
  for (const palabra of palabras(b)) {
    if (buscadas.has(palabra)) return true;
  }
  return false;
}

/** Saca portada, etiquetas y estudio de la página JSON del producto. */
function extraerProducto(datos, slug) {
  const paginas = Array.isArray(datos.pages) ? datos.pages : [];

  let imagen = '';
  let etiquetas = [];
  let desarrollador = '';

  for (const pagina of paginas) {
    const contenido = pagina.data || {};

    const candidata = (contenido.about && contenido.about.image && contenido.about.image.src)
      || (contenido.hero && contenido.hero.portraitBackgroundImageUrl)
      || (contenido.hero && contenido.hero.backgroundImageUrl)
      || '';
    if (!imagen && candidata) imagen = candidata;

    const tags = (contenido.meta && Array.isArray(contenido.meta.tags)) ? contenido.meta.tags : [];
    if (!etiquetas.length && tags.length) etiquetas = tags;

    if (!desarrollador && contenido.about && contenido.about.developerAttribution) {
      desarrollador = contenido.about.developerAttribution;
    }
  }

  return {
    slug,
    titulo: (datos.productName || datos._title || '').trim(),
    imagen,
    etiquetas: etiquetas.filter((tag) => typeof tag === 'string' && tag.trim()),
    desarrollador: desarrollador.trim(),
  };
}

/** Pide una página de producto. Devuelve null si no existe. */
async function pedirProducto(slug) {
  const respuesta = await fetch(`${BASE}/${IDIOMA}/content/products/${slug}`, {
    headers: { 'accept': 'application/json', 'user-agent': 'hoard/1.0' },
    signal: AbortSignal.timeout(TIEMPO_LIMITE),
  });

  if (respuesta.status === 404) return null;
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  return respuesta.json();
}

/**
 * Busca un juego por su slug exacto (el que viene en el feed de Epic).
 * Devuelve null si no hay página con ese slug.
 */
export async function buscarPorSlug(slug, opciones = {}) {
  const { pausaMs = PAUSA_POR_DEFECTO } = opciones;
  if (!slug) return null;
  try {
    const datos = await pedirProducto(aSlug(slug));
    return datos ? extraerProducto(datos, aSlug(slug)) : null;
  } catch (error) {
    return null;
  } finally {
    await dormir(pausaMs);
  }
}

/**
 * Busca un juego por título, probando variantes del slug.
 * Devuelve { slug, titulo, imagen, etiquetas, desarrollador } o null.
 * Nunca tira excepción: si algo falla, devuelve null.
 */
export async function buscarPorTitulo(titulo, opciones = {}) {
  const { pausaMs = PAUSA_POR_DEFECTO, alProbar = null } = opciones;

  for (const slug of variantesDeSlug(titulo)) {
    if (alProbar) alProbar(slug);
    let datos = null;
    try {
      datos = await pedirProducto(slug);
    } catch (error) {
      datos = null; // un pedido que falla no corta la búsqueda
    }
    await dormir(pausaMs);

    if (!datos) continue;
    const producto = extraerProducto(datos, slug);
    if (!pareceElMismo(titulo, producto.titulo)) continue;
    return producto;
  }

  return null;
}

// ---------------------------------------------------------------------------
// Cache: para no volver a pedir lo que ya resolvimos (o ya sabemos que no está)
// ---------------------------------------------------------------------------

export async function cargarCache(ruta) {
  try {
    const datos = JSON.parse(await readFile(ruta, 'utf8'));
    if (datos && typeof datos.productos === 'object' && datos.productos) return datos;
  } catch (error) {
    // no existe todavía o está roto: arrancamos de cero
  }
  return { version: 1, productos: {} };
}

export async function guardarCache(ruta, cache) {
  await writeFile(ruta, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
}
