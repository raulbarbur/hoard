/**
 * Cosas que comparten los scripts que arman la biblioteca
 * (legendary-a-library.mjs para Epic, steam-a-library.mjs para Steam).
 *
 * La idea: cada script agrega o actualiza SUS juegos y no toca los de la otra
 * plataforma. Un juego que está en las dos queda en una sola fila con las dos
 * plataformas.
 *
 * Sin dependencias.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

/** Clave para comparar títulos: sin mayúsculas, acentos ni signos. */
export function claveTitulo(titulo) {
  return String(titulo || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Lee data/library.json; si no existe o está roto, arranca vacío. */
export async function leerBiblioteca(raiz) {
  const vacia = { generado: null, origen: '', total: 0, juegos: [] };
  try {
    const crudo = await readFile(join(raiz, 'data', 'library.json'), 'utf8');
    const datos = JSON.parse(crudo);
    const juegos = Array.isArray(datos) ? datos : (Array.isArray(datos.juegos) ? datos.juegos : []);
    return { ...vacia, ...(Array.isArray(datos) ? {} : datos), juegos };
  } catch (e) {
    return vacia;
  }
}

/** Plataformas de un juego, siempre como lista y siempre en el mismo orden. */
export function plataformasDe(juego) {
  const lista = Array.isArray(juego && juego.plataformas)
    ? juego.plataformas
    : [(juego && juego.plataforma) || 'epic'];
  const orden = ['epic', 'steam'];
  const limpias = [...new Set(lista.filter(Boolean).map((p) => String(p).toLowerCase()))];
  return limpias.sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
}

/**
 * Mete los juegos nuevos en la biblioteca que ya había.
 * - Mismo título (normalizado) = misma fila: se suman las plataformas.
 * - Los campos que trae el juego nuevo pisan a los viejos; los vacíos no borran.
 * - Lo que no está en `nuevos` queda como estaba (así no se pierde la otra plataforma).
 */
export function fusionarBiblioteca(previos, nuevos, plataforma) {
  const porClave = new Map();
  const orden = [];

  const agregar = (juego) => {
    const clave = claveTitulo(juego.titulo);
    if (!clave) return;
    const actual = porClave.get(clave);
    if (!actual) {
      porClave.set(clave, { ...juego, plataformas: plataformasDe(juego) });
      orden.push(clave);
      return;
    }
    const mezclado = { ...actual };
    for (const [campo, valor] of Object.entries(juego)) {
      if (campo === 'plataformas') continue;
      const vale = Array.isArray(valor) ? valor.length > 0 : (valor !== '' && valor !== null && valor !== undefined);
      if (vale) mezclado[campo] = valor;
    }
    mezclado.plataformas = plataformasDe({ plataformas: [...plataformasDe(actual), ...plataformasDe(juego)] });
    porClave.set(clave, mezclado);
  };

  for (const juego of previos) agregar(juego);
  for (const juego of nuevos) agregar({ ...juego, plataformas: juego.plataformas || [plataforma] });

  return orden.map((clave) => porClave.get(clave));
}

/** Escribe data/library.json y data/library.js (el .js es para abrir con file://). */
export async function escribirBiblioteca(raiz, juegos, origen) {
  const salida = {
    generado: new Date().toISOString(),
    origen,
    total: juegos.length,
    juegos,
  };
  const carpeta = join(raiz, 'data');
  await mkdir(carpeta, { recursive: true });
  await writeFile(join(carpeta, 'library.json'), `${JSON.stringify(salida, null, 2)}\n`, 'utf8');
  await writeFile(
    join(carpeta, 'library.js'),
    `// Generado por los scripts de la carpeta scripts/ — no lo edites a mano.\nwindow.BIBLIOTECA_EPIC = ${JSON.stringify(juegos, null, 2)};\n`,
    'utf8',
  );
  return salida;
}

/** Cuenta cuántos juegos hay por plataforma, para el resumen final. */
export function contarPorPlataforma(juegos) {
  const conteo = {};
  for (const juego of juegos) {
    for (const plataforma of plataformasDe(juego)) {
      conteo[plataforma] = (conteo[plataforma] || 0) + 1;
    }
  }
  return conteo;
}
