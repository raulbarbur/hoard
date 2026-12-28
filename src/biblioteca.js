/* ==========================================================================
   Hoard - quien esta en tu biblioteca
   La lista de juegos no se publica en el repo: vive en el dispositivo.
   ========================================================================== */

// La misma clave que ya usa la pagina, para no duplicar datos.
export const CLAVE_BIBLIOTECA = 'epic-gratis:biblioteca:v1';

/** Clave para comparar titulos: sin acentos, sin mayusculas, sin simbolos. */
export function claveTitulo(texto) {
  return (texto || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Convierte una lista de juegos (objetos o titulos sueltos) en un Set de claves. */
export function titulosTenidos(items) {
  const claves = new Set();
  for (const item of items || []) {
    const titulo = typeof item === 'string' ? item : item && item.titulo;
    const clave = claveTitulo(titulo);
    if (clave) claves.add(clave);
  }
  return claves;
}

/**
 * Lee la biblioteca del dispositivo (localStorage). Si no hay nada, devuelve
 * null. El almacen se pasa como parametro para poder testear sin navegador.
 */
export function leerBibliotecaLocal(almacen) {
  if (!almacen || typeof almacen.getItem !== 'function') return null;
  try {
    const crudo = almacen.getItem(CLAVE_BIBLIOTECA);
    if (!crudo) return null;
    const datos = JSON.parse(crudo);
    const items = Array.isArray(datos) ? datos : datos.juegos;
    return Array.isArray(items) && items.length ? items : null;
  } catch {
    return null;
  }
}

/**
 * Devuelve { items, origen } con la primera fuente que tenga datos:
 * el dispositivo, despues data/library.json, y si no hay nada, lista vacia.
 * `buscar` es el fetch (se inyecta para poder testear).
 */
export async function cargarBiblioteca({ almacen, buscar } = {}) {
  const local = leerBibliotecaLocal(almacen);
  if (local) return { items: local, origen: 'dispositivo' };

  if (typeof buscar === 'function') {
    try {
      const respuesta = await buscar('data/library.json', { cache: 'no-store' });
      if (respuesta && respuesta.ok) {
        const datos = await respuesta.json();
        const items = Array.isArray(datos) ? datos : datos.juegos;
        if (Array.isArray(items) && items.length) return { items, origen: 'archivo' };
      }
    } catch {
      // sin archivo: seguimos con la lista vacia
    }
  }

  return { items: [], origen: 'ninguna' };
}
