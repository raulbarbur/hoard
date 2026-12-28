// Tests de lo que se ve. Sin navegador: la vista devuelve HTML como texto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { escapar, fechaCorta, textoVentana, textoPrecio, tarjeta, lista, resumen } from '../src/vista-gratis.js';
import { titulosTenidos } from '../src/biblioteca.js';

const juego = {
  id: 'abc',
  titulo: 'Juego de prueba',
  estado: 'actual',
  desde: '2026-12-24T16:00:00.000Z',
  hasta: '2026-12-31T16:00:00.000Z',
  precioOriginal: 59.99,
  moneda: 'USD',
  imagen: 'https://cdn/tall.jpg',
  tienda: 'https://store.epicgames.com/es-AR/p/juego',
};

test('escapa lo que viene del feed', () => {
  assert.equal(escapar('<b>"Hola" & adios</b>'), '&lt;b&gt;&quot;Hola&quot; &amp; adios&lt;/b&gt;');
  assert.equal(escapar(null), '');
});

test('la fecha se muestra en horario de Argentina, siempre', () => {
  assert.equal(fechaCorta('2026-12-31T16:00:00.000Z'), '31/12 13:00');
  assert.equal(fechaCorta(null), '');
  assert.equal(fechaCorta('no es una fecha'), '');
});

test('el texto de la ventana dice cuando empieza o cuando termina', () => {
  assert.equal(textoVentana(juego), 'Gratis hasta el 31/12 13:00');
  assert.equal(textoVentana({ ...juego, estado: 'proximo' }), 'Desde el 24/12 13:00');
});

test('el precio original se muestra tachado, y si no hay precio dice Gratis', () => {
  assert.equal(textoPrecio(juego), 'US$ 60');
  assert.equal(textoPrecio({ ...juego, precioOriginal: 0 }), 'Gratis');
  assert.equal(textoPrecio({ ...juego, precioOriginal: 15000, moneda: 'ARS' }), '$ 15.000');
});

test('la tarjeta lleva titulo, portada, cuando y el link a la tienda', () => {
  const html = tarjeta(juego);
  assert.match(html, /Juego de prueba/);
  assert.match(html, /https:\/\/cdn\/tall\.jpg/);
  assert.match(html, /Gratis hasta el 31\/12 13:00/);
  assert.match(html, /href="https:\/\/store\.epicgames\.com\/es-AR\/p\/juego"/);
  assert.match(html, /Para reclamar/);
});

test('un juego que ya esta en la biblioteca se marca, sin importar acentos ni mayusculas', () => {
  const tenidos = titulosTenidos([{ titulo: 'JUEGO DE PRUEBA' }]);
  const html = tarjeta(juego, { tenidos });
  assert.match(html, /Ya lo tenes/);
  assert.doesNotMatch(html, /Para reclamar/);
});

test('un juego sin precio original no muestra el Gratis tachado', () => {
  const html = tarjeta({ ...juego, precioOriginal: 0 });
  assert.match(html, /precio--gratis/);
});

test('un titulo con HTML no puede romper la pagina', () => {
  const html = tarjeta({ ...juego, titulo: '<script>alert(1)</script>' });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('un juego sin portada ni tienda igual dibuja la tarjeta', () => {
  const html = tarjeta({ ...juego, imagen: null, imagenAncha: null, tienda: null });
  assert.match(html, /tarjeta__portada--vacia/);
  assert.doesNotMatch(html, /tarjeta__link/);
});

test('la lista dibuja una tarjeta por juego', () => {
  const html = lista([juego, { ...juego, id: 'dos', titulo: 'Otro' }]);
  assert.equal(html.match(/<article/g).length, 2);
  assert.equal(lista([]), '');
});

test('el resumen cuenta los actuales y los que vienen', () => {
  const texto = resumen(
    [juego, { ...juego, estado: 'proximo' }, { ...juego, estado: 'proximo' }],
    '2026-12-27T09:00:00.000Z',
  );
  assert.match(texto, /1 gratis ahora/);
  assert.match(texto, /2 por venir/);
  assert.match(texto, /datos del 27\/12 06:00/);
});
