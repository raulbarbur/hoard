#!/usr/bin/env node
/**
 * Suma tu biblioteca de Steam a data/library.json (la de Epic queda como está).
 *
 * Uso:
 *   STEAM_API_KEY=xxxx STEAM_ID=tu_vanity_o_steamid64 node scripts/steam-a-library.mjs
 *
 * Variables de entorno:
 *   STEAM_API_KEY   clave gratis de https://steamcommunity.com/dev/apikey
 *   STEAM_ID        tu perfil: la URL personalizada (vanity) o el SteamID64
 *
 * Opciones:
 *   --seco          muestra lo que haría, sin escribir archivos
 *
 * Requisitos del lado de Steam:
 *   - El perfil tiene que tener "Detalles de juegos" en público, si no la API
 *     devuelve la lista vacía (el script lo avisa y no rompe nada).
 *
 * Si falta la clave, el perfil está privado o la API falla, el script avisa y
 * termina bien (exit 0) sin tocar la biblioteca: la parte de Steam queda como
 * estaba y el resto de la corrida sigue.
 *
 * Sin dependencias.
 */

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  leerBiblioteca, fusionarBiblioteca, escribirBiblioteca, contarPorPlataforma,
} from './biblioteca.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.steampowered.com';
const CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const CLAVE = process.env.STEAM_API_KEY || '';
const ID = process.env.STEAM_ID || '';
const seco = process.argv.includes('--seco');

/** Avisa y sale sin tocar nada. La corrida del Action no se rompe por Steam. */
function salirConAviso(mensaje) {
  console.warn(`Steam: ${mensaje}`);
  console.warn('Steam: la biblioteca queda como estaba.');
  process.exit(0);
}

async function pedir(url, { intentos = 3 } = {}) {
  let ultimoError = null;
  for (let intento = 1; intento <= intentos; intento += 1) {
    try {
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (respuesta.status === 403 || respuesta.status === 401) {
        throw new Error('Steam rechazó la clave (revisá STEAM_API_KEY)');
      }
      if (!respuesta.ok) throw new Error(`Steam respondió ${respuesta.status}`);
      return await respuesta.json();
    } catch (error) {
      ultimoError = error;
      if (intento < intentos) await new Promise((r) => setTimeout(r, 1500 * intento));
    }
  }
  throw ultimoError;
}

/** Acepta un SteamID64 o una URL personalizada (vanity) y devuelve el SteamID64. */
async function resolverSteamId(valor) {
  if (/^\d{17}$/.test(valor)) return valor;

  // Por si pegaron la URL entera del perfil
  const vanity = valor
    .replace(/^https?:\/\/(www\.)?steamcommunity\.com\//i, '')
    .replace(/^id\//i, '')
    .replace(/\/.*$/, '')
    .trim();
  if (!vanity) return '';

  const url = `${API}/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(CLAVE)}&vanityurl=${encodeURIComponent(vanity)}&format=json`;
  const datos = await pedir(url);
  const respuesta = datos && datos.response;
  if (respuesta && respuesta.success === 1 && respuesta.steamid) return respuesta.steamid;
  return '';
}

/** Portada horizontal del juego en el CDN de Steam (no hace falta clave). */
function portada(appid) {
  return `${CDN}/${appid}/header.jpg`;
}

function horas(minutos) {
  const valor = Number(minutos) || 0;
  if (!valor) return 0;
  return Math.round((valor / 60) * 10) / 10;
}

async function principal() {
  if (!CLAVE) salirConAviso('falta STEAM_API_KEY (secrets del repo o variable de entorno).');
  if (!ID) salirConAviso('falta STEAM_ID (tu vanity o tu SteamID64).');

  let steamid;
  try {
    steamid = await resolverSteamId(ID);
  } catch (error) {
    salirConAviso(`no pude resolver el perfil "${ID}": ${error.message}`);
  }
  if (!steamid) salirConAviso(`no encontré el perfil "${ID}" (revisá la URL personalizada).`);

  let datos;
  try {
    const url = `${API}/IPlayerService/GetOwnedGames/v1/?key=${encodeURIComponent(CLAVE)}`
      + `&steamid=${steamid}&include_appinfo=1&include_played_free_games=1&format=json`;
    datos = await pedir(url);
  } catch (error) {
    salirConAviso(`la API no respondió: ${error.message}`);
  }

  const lista = (datos && datos.response && datos.response.games) || [];
  if (!lista.length) {
    salirConAviso('Steam devolvió 0 juegos. Casi siempre es porque el perfil tiene '
      + '"Detalles de juegos" en privado (Steam → Perfil → Editar perfil → Privacidad).');
  }

  const juegos = lista
    .filter((juego) => juego && juego.name)
    .map((juego) => ({
      titulo: String(juego.name).trim(),
      plataformas: ['steam'],
      appid: juego.appid,
      imagen: portada(juego.appid),
      horas: horas(juego.playtime_forever),
      horasUltimas: horas(juego.playtime_2weeks),
    }));

  const previa = await leerBiblioteca(RAIZ);
  const fusionada = fusionarBiblioteca(previa.juegos || [], juegos, 'steam');
  const conteo = contarPorPlataforma(fusionada);

  console.log(`Steam: ${juegos.length} juego(s) en la cuenta (${steamid}).`);
  console.log(`Biblioteca total: ${fusionada.length} juego(s)`
    + ` — epic: ${conteo.epic || 0}, steam: ${conteo.steam || 0}.`);

  if (seco) {
    console.log('(--seco: no escribí nada)');
    return;
  }

  const salida = await escribirBiblioteca(RAIZ, fusionada, 'Legendary (Epic) + Steam');
  console.log(`Listo: ${salida.total} juego(s) en data/library.json y data/library.js.`);
  console.log('  El Action lo commitea solo; si lo corrés en la PC, subí los dos archivos.');
}

principal().catch((error) => {
  console.warn(`Steam: no se pudo actualizar (${error.message}).`);
  console.warn('Steam: la biblioteca queda como estaba.');
  process.exit(0);
});
