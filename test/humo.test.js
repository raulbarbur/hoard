// Test de humo de punta a punta, sin navegador: lee la pagina, los modulos y el
// archivo de datos reales, dibuja las tarjetas y revisa que haya una por juego.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lista, resumen } from '../src/vista-gratis.js';
import { titulosTenidos } from '../src/biblioteca.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

const pagina = await readFile(join(RAIZ, 'rodaja-1.html'), 'utf8');
const datos = JSON.parse(await readFile(join(RAIZ, 'data', 'gratis-rodaja1.json'), 'utf8'));

test('la pagina carga los modulos y el archivo de datos', () => {
  assert.match(pagina, /<script type="module">/);
  assert.match(pagina, /from '\.\/src\/vista-gratis\.js'/);
  assert.match(pagina, /from '\.\/src\/biblioteca\.js'/);
  assert.match(pagina, /data\/gratis-rodaja1\.json/);
});

test('la pagina tiene donde dibujar y un resumen', () => {
  assert.match(pagina, /<main class="grilla" id="lista"/);
  assert.match(pagina, /id="resumen"/);
  assert.match(pagina, /<h1>Hoard<\/h1>/);
  assert.match(pagina, /Tus juegos gratis y tu biblioteca/);
});

test('los datos reales se dibujan completos: una tarjeta por juego', () => {
  const html = lista(datos.juegos, { tenidos: titulosTenidos([]) });
  assert.equal(html.match(/<article/g).length, datos.juegos.length);
  for (const juego of datos.juegos) {
    assert.ok(html.includes(juego.titulo.replace(/&/g, '&amp;').replace(/</g, '&lt;')), `falta ${juego.titulo}`);
  }
  assert.ok(html.includes('Gratis ahora') || html.includes('Gratis hasta') || html.includes('Desde el'));
});

test('el resumen de los datos reales no queda vacio', () => {
  const texto = resumen(datos.juegos, datos.generado);
  assert.match(texto, /gratis ahora/);
});
