#!/usr/bin/env node
/**
 * Convierte el CSV de Legendary en la biblioteca que lee la página, con
 * portada y etiquetas de Epic para cada juego.
 *
 * Uso:
 *   1) En la PC, con Legendary instalado:
 *        legendary list --csv > biblioteca.csv
 *   2) Acá:
 *        node scripts/legendary-a-library.mjs biblioteca.csv
 *
 * Opciones:
 *   --limite 20        prueba con los primeros 20 (para ver cómo sale antes de los 500)
 *   --reintentar       vuelve a buscar los que antes no encontró
 *   --sin-catalogo     no consulta Epic: arma la lista solo con los títulos
 *   --pausa 500        milisegundos entre pedidos (por defecto 300)
 *
 * Escribe data/library.json, data/library.js y actualiza data/cache-epic.json
 * (el cache evita repetir pedidos en la próxima corrida).
 *
 * Sin dependencias.
 */

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buscarPorTitulo, claveTitulo, cargarCache, guardarCache } from './epic-catalogo.mjs';
import {
  leerBiblioteca, fusionarBiblioteca, escribirBiblioteca, contarPorPlataforma,
} from './biblioteca.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVO_CACHE = join(RAIZ, 'data', 'cache-epic.json');

// ---------------------------------------------------------------------------
// Argumentos
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const archivo = args.find((a) => !a.startsWith('--'));
const limite = Number((args.find((a) => a.startsWith('--limite')) || '').split('=')[1]
  || (args[args.indexOf('--limite') + 1] || 0)) || 0;
const reintentar = args.includes('--reintentar');
const sinCatalogo = args.includes('--sin-catalogo');
const indicePausa = args.indexOf('--pausa');
const pausaMs = indicePausa !== -1 ? Number(args[indicePausa + 1]) || 300 : 300;

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

/** Parser CSV mínimo: maneja comillas, comas y saltos de línea dentro de comillas. */
function parsearCSV(texto) {
  const filas = [];
  let fila = [];
  let campo = '';
  let entreComillas = false;

  for (let i = 0; i < texto.length; i += 1) {
    const caracter = texto[i];

    if (entreComillas) {
      if (caracter === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i += 1; } else { entreComillas = false; }
      } else {
        campo += caracter;
      }
      continue;
    }

    if (caracter === '"') { entreComillas = true; continue; }
    if (caracter === ',') { fila.push(campo); campo = ''; continue; }
    if (caracter === '\r') continue;
    if (caracter === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; continue; }
    campo += caracter;
  }

  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter((f) => f.some((c) => c.trim() !== ''));
}

/** Busca la columna del título; si no hay encabezado, usa la segunda columna. */
function columnaTitulo(encabezado) {
  const buscadas = ['app title', 'title', 'titulo', 'título', 'nombre', 'name'];
  for (const buscada of buscadas) {
    const indice = encabezado.findIndex((columna) => columna.trim().toLowerCase() === buscada);
    if (indice !== -1) return indice;
  }
  return encabezado.length > 1 ? 1 : 0;
}

// ---------------------------------------------------------------------------
// Principal
// ---------------------------------------------------------------------------
async function principal() {
  if (!archivo) {
    console.error('Falta el archivo. Uso: node scripts/legendary-a-library.mjs biblioteca.csv');
    process.exit(1);
  }

  const texto = (await readFile(archivo, 'utf8')).replace(/^\uFEFF/, '');
  const filas = parsearCSV(texto);
  if (!filas.length) {
    console.error('El CSV está vacío.');
    process.exit(1);
  }

  const encabezado = filas[0];
  const indice = columnaTitulo(encabezado);
  const primeraEsEncabezado = /title|titulo|título|nombre|name/i.test(encabezado.join(','));

  let titulos = filas
    .slice(primeraEsEncabezado ? 1 : 0)
    .map((fila) => (fila[indice] || '').trim())
    .filter(Boolean);

  // Sacamos repetidos sin cambiar el orden
  const vistos = new Set();
  titulos = titulos.filter((titulo) => {
    const clave = claveTitulo(titulo);
    if (!clave || vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });

  if (limite > 0) titulos = titulos.slice(0, limite);

  console.log(`${titulos.length} juego(s) para procesar${sinCatalogo ? ' (sin consultar el catálogo)' : ''}.`);

  const cache = await cargarCache(ARCHIVO_CACHE);
  const juegos = [];
  let encontrados = 0;
  let sinPortada = 0;
  let fallos = 0;

  for (const [indiceJuego, titulo] of titulos.entries()) {
    const clave = claveTitulo(titulo);
    const guardado = cache.productos[clave];

    let producto = guardado || null;

    if (!producto && !sinCatalogo && (guardado === undefined || reintentar)) {
      producto = await buscarPorTitulo(titulo, { pausaMs });
      cache.productos[clave] = producto; // null queda guardado: no lo volvemos a pedir
    }

    if (producto) {
      encontrados += 1;
      if (!producto.imagen) sinPortada += 1;
    } else if (!sinCatalogo) {
      fallos += 1;
    }

    juegos.push({
      titulo,
      plataformas: ['epic'],
      imagen: (producto && producto.imagen) || '',
      etiquetas: (producto && producto.etiquetas) || [],
      desarrollador: (producto && producto.desarrollador) || '',
      slug: (producto && producto.slug) || '',
    });

    if ((indiceJuego + 1) % 25 === 0 || indiceJuego === titulos.length - 1) {
      console.log(`  ${indiceJuego + 1}/${titulos.length} … ${encontrados} con datos, ${fallos} sin encontrar`);
    }
  }

  // Lo de Steam que ya estaba en la biblioteca no se toca
  const previa = await leerBiblioteca(RAIZ);
  const fusionada = fusionarBiblioteca(previa.juegos || [], juegos, 'epic');
  const conteo = contarPorPlataforma(fusionada);

  if (!sinCatalogo) await guardarCache(ARCHIVO_CACHE, cache);

  const origen = sinCatalogo
    ? 'legendary list --csv'
    : 'legendary list --csv + catálogo de Epic';
  const salida = await escribirBiblioteca(RAIZ, fusionada, origen);

  console.log('');
  console.log(`Listo: ${salida.total} juego(s) en data/library.json y data/library.js`
    + ` (epic: ${conteo.epic || 0}, steam: ${conteo.steam || 0})`);
  console.log('  Subí los dos archivos al repo: la página los lee de ahí.');
  if (!sinCatalogo) {
    console.log(`  con portada o etiquetas: ${encontrados}`);
    console.log(`  sin encontrar en el catálogo: ${fallos} (quedan con las iniciales)`);
    if (sinPortada) console.log(`  encontrados pero sin portada: ${sinPortada}`);
    console.log('  El cache quedó en data/cache-epic.json: la próxima corrida no repite pedidos.');
  }
}

principal().catch((error) => {
  console.error(`No se pudo convertir el CSV: ${error.message}`);
  process.exit(1);
});
