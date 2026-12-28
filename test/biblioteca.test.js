// Tests de "quien esta en tu biblioteca". El almacen y el fetch se inyectan,
// asi se prueba sin navegador y sin archivos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLAVE_BIBLIOTECA, claveTitulo, titulosTenidos, leerBibliotecaLocal, cargarBiblioteca } from '../src/biblioteca.js';

test('la clave del titulo ignora acentos, mayusculas y simbolos', () => {
  assert.equal(claveTitulo("Marvel's Guardians of the Galaxy"), 'marvel s guardians of the galaxy');
  assert.equal(claveTitulo('Pokemon Rojo'), claveTitulo('pokemon rojo'));
});

test('los titulos se juntan vengan como objetos o como texto', () => {
  const tenidos = titulosTenidos([{ titulo: 'Hades' }, 'Hollow Knight', { titulo: '' }]);
  assert.equal(tenidos.size, 2);
  assert.ok(tenidos.has('hades'));
});

test('lee la biblioteca guardada en el dispositivo', () => {
  const almacen = {
    getItem: (clave) => (clave === CLAVE_BIBLIOTECA ? JSON.stringify({ juegos: [{ titulo: 'Hades' }] }) : null),
  };
  assert.deepEqual(leerBibliotecaLocal(almacen), [{ titulo: 'Hades' }]);
});

test('sin almacen, o con basura adentro, devuelve null', () => {
  assert.equal(leerBibliotecaLocal(null), null);
  assert.equal(leerBibliotecaLocal({ getItem: () => null }), null);
  assert.equal(leerBibliotecaLocal({ getItem: () => '{no es json' }), null);
});

test('cargarBiblioteca prefiere el dispositivo', async () => {
  const almacen = { getItem: () => JSON.stringify({ juegos: [{ titulo: 'Hades' }] }) };
  const buscar = async () => {
    throw new Error('no deberia pedir el archivo');
  };
  const resultado = await cargarBiblioteca({ almacen, buscar });
  assert.equal(resultado.origen, 'dispositivo');
});

test('cargarBiblioteca cae a data/library.json si el dispositivo esta vacio', async () => {
  const buscar = async (ruta) => ({
    ok: ruta === 'data/library.json',
    json: async () => ({ juegos: [{ titulo: 'Elden Ring' }] }),
  });
  const resultado = await cargarBiblioteca({ almacen: { getItem: () => null }, buscar });
  assert.equal(resultado.origen, 'archivo');
  assert.equal(resultado.items[0].titulo, 'Elden Ring');
});

test('sin dispositivo y sin archivo, la biblioteca queda vacia y no rompe', async () => {
  const buscar = async () => ({ ok: false, json: async () => ({}) });
  const resultado = await cargarBiblioteca({ almacen: { getItem: () => null }, buscar });
  assert.deepEqual(resultado, { items: [], origen: 'ninguna' });
});
