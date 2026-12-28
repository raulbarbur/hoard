// Tests del archivo de datos que consume la pagina.
// Si el script escribe algo raro, esto lo frena antes de que llegue a la pantalla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVO = join(RAIZ, 'data', 'gratis-rodaja1.json');

const datos = JSON.parse(await readFile(ARCHIVO, 'utf8'));

test('el archivo trae la forma esperada', () => {
  assert.equal(typeof datos.generado, 'string');
  assert.ok(!Number.isNaN(Date.parse(datos.generado)), 'generado tiene que ser una fecha');
  assert.ok(Array.isArray(datos.juegos), 'juegos tiene que ser una lista');
  assert.equal(datos.total, datos.juegos.length);
  assert.ok(datos.juegos.length > 0, 'sin juegos no hay nada que mostrar');
});

test('cada juego tiene lo minimo para dibujarse', () => {
  for (const juego of datos.juegos) {
    assert.ok(juego.id, `falta id en ${juego.titulo}`);
    assert.ok(juego.titulo && juego.titulo.trim(), 'falta titulo');
    assert.ok(['actual', 'proximo'].includes(juego.estado), `estado raro en ${juego.titulo}`);
    assert.ok(juego.desde && !Number.isNaN(Date.parse(juego.desde)), `falta desde en ${juego.titulo}`);
    assert.ok(juego.hasta && !Number.isNaN(Date.parse(juego.hasta)), `falta hasta en ${juego.titulo}`);
  }
});

test('no hay ids repetidos', () => {
  const ids = datos.juegos.map((j) => j.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('la ventana de cada oferta cierra despues de abrir', () => {
  for (const juego of datos.juegos) {
    assert.ok(Date.parse(juego.hasta) > Date.parse(juego.desde), `ventana invertida en ${juego.titulo}`);
  }
});

test('los links de la tienda son https de Epic', () => {
  for (const juego of datos.juegos.filter((j) => j.tienda)) {
    assert.match(juego.tienda, /^https:\/\/store\.epicgames\.com\//);
  }
});
