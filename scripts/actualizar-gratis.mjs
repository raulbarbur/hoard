#!/usr/bin/env node
/**
 * Baja los juegos gratis de Epic y escribe data/gratis-rodaja1.json.
 *
 * Uso:
 *   node scripts/actualizar-gratis.mjs              # baja el feed de Epic
 *   node scripts/actualizar-gratis.mjs --seco       # muestra, no escribe
 *   node scripts/actualizar-gratis.mjs --entrada feed.json   # usa un feed guardado (sin internet)
 *
 * Sin dependencias: fetch y fs vienen con Node 20 o mas nuevo.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { URL_FEED, armarDatos } from '../src/epic-gratis.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = join(RAIZ, 'data', 'gratis-rodaja1.json');
const seco = process.argv.includes('--seco');

/** El archivo de --entrada, si lo pidieron. */
function rutaEntrada() {
  const i = process.argv.indexOf('--entrada');
  return i !== -1 ? process.argv[i + 1] : null;
}

/** Pide el feed, con dos reintentos y tiempo limite. */
async function bajarFeed(url, intentos = 3) {
  let ultimoError = null;
  for (let intento = 1; intento <= intentos; intento += 1) {
    try {
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!respuesta.ok) throw new Error(`Epic respondio ${respuesta.status}`);
      return await respuesta.json();
    } catch (error) {
      ultimoError = error;
      if (intento < intentos) await new Promise((r) => setTimeout(r, 1500 * intento));
    }
  }
  throw ultimoError;
}

async function main() {
  const entrada = rutaEntrada();
  const feed = entrada
    ? JSON.parse(await readFile(join(RAIZ, entrada), 'utf8'))
    : await bajarFeed(URL_FEED);

  const datos = armarDatos(feed);

  if (!datos.total) {
    console.warn('Epic no devolvio juegos gratis. No toco el archivo que ya estaba.');
    return;
  }

  if (!seco) {
    await mkdir(join(RAIZ, 'data'), { recursive: true });
    await writeFile(SALIDA, `${JSON.stringify(datos, null, 2)}\n`, 'utf8');
  }

  const actuales = datos.juegos.filter((j) => j.estado === 'actual');
  const proximos = datos.juegos.filter((j) => j.estado === 'proximo');
  console.log(`Gratis ahora (${actuales.length}):`);
  for (const j of actuales) console.log(`  - ${j.titulo}`);
  if (proximos.length) {
    console.log(`Por venir (${proximos.length}):`);
    for (const j of proximos) console.log(`  - ${j.titulo}`);
  }
  console.log(seco ? 'Modo seco: no escribi nada.' : `Escrito: ${SALIDA}`);
}

main().catch((error) => {
  console.error(`Fallo: ${error.message}`);
  process.exit(1);
});
