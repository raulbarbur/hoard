// Tests de la normalizacion del feed. Escribir el test primero es la regla 1:
// esto define que significa "el juego quedo bien armado".
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapear, mapearTodos, ordenar, armarDatos } from '../src/epic-gratis.js';

/** Un elemento del feed con lo minimo, y encima lo que quiera cada test. */
function elemento(extra = {}) {
  return {
    id: 'abc123',
    title: 'Juego de prueba',
    description: 'Una descripcion',
    productSlug: 'juego-de-prueba',
    keyImages: [
      { type: 'Thumbnail', url: 'https://cdn/thumb.jpg' },
      { type: 'OfferImageTall', url: 'https://cdn/tall.jpg' },
    ],
    price: { totalPrice: { originalPrice: 5999, currencyCode: 'USD' } },
    seller: { name: 'Estudio' },
    tags: [{ name: 'Accion' }, { name: 'Indie' }],
    promotions: {
      promotionalOffers: [
        { promotionalOffers: [{ startDate: '2026-12-24T16:00:00.000Z', endDate: '2026-12-31T16:00:00.000Z' }] },
      ],
    },
    ...extra,
  };
}

test('un elemento sin ventana de oferta no es un regalo', () => {
  assert.equal(mapear(elemento({ promotions: {} })), null);
});

test('arma un juego que esta gratis ahora', () => {
  const juego = mapear(elemento());
  assert.equal(juego.estado, 'actual');
  assert.equal(juego.titulo, 'Juego de prueba');
  assert.equal(juego.desde, '2026-12-24T16:00:00.000Z');
  assert.equal(juego.hasta, '2026-12-31T16:00:00.000Z');
  assert.equal(juego.precioOriginal, 59.99);
  assert.equal(juego.moneda, 'USD');
  assert.equal(juego.tienda, 'https://store.epicgames.com/es-AR/p/juego-de-prueba');
  assert.deepEqual(juego.etiquetas, ['Accion', 'Indie']);
});

test('arma un juego que todavia no empezo', () => {
  const juego = mapear(
    elemento({
      promotions: {
        upcomingPromotionalOffers: [
          { promotionalOffers: [{ startDate: '2027-01-01T16:00:00.000Z', endDate: '2027-01-08T16:00:00.000Z' }] },
        ],
      },
    }),
  );
  assert.equal(juego.estado, 'proximo');
  assert.equal(juego.desde, '2027-01-01T16:00:00.000Z');
});

test('prefiere la portada vertical y cae a la que haya', () => {
  assert.equal(mapear(elemento()).imagen, 'https://cdn/tall.jpg');
  const soloAncha = mapear(
    elemento({ keyImages: [{ type: 'OfferImageWide', url: 'https://cdn/ancha.jpg' }] }),
  );
  assert.equal(soloAncha.imagen, 'https://cdn/ancha.jpg');
  assert.equal(soloAncha.imagenAncha, 'https://cdn/ancha.jpg');
});

test('si falta productSlug usa urlSlug para el link de la tienda', () => {
  const juego = mapear(elemento({ productSlug: null, urlSlug: 'otro-slug' }));
  assert.equal(juego.tienda, 'https://store.epicgames.com/es-AR/p/otro-slug');
});

test('si no hay slug, no inventa un link', () => {
  assert.equal(mapear(elemento({ productSlug: null, urlSlug: null })).tienda, null);
});

test('una descripcion igual al titulo no se repite', () => {
  const juego = mapear(elemento({ description: 'Juego de prueba' }));
  assert.equal(juego.descripcion, '');
});

test('mapearTodos saltea los que no son regalos y respeta el orden', () => {
  const juegos = mapearTodos([
    elemento({ id: 'uno', title: 'Uno' }),
    elemento({ id: 'dos', promotions: {} }),
    elemento({ id: 'tres', title: 'Tres' }),
  ]);
  assert.deepEqual(juegos.map((j) => j.id), ['uno', 'tres']);
});

test('los que estan ahora van antes que los que vienen', () => {
  const actual = mapear(elemento({ id: 'actual' }));
  const proximo = mapear(
    elemento({
      id: 'proximo',
      promotions: {
        upcomingPromotionalOffers: [{ promotionalOffers: [{ startDate: '2027-01-01T16:00:00.000Z' }] }],
      },
    }),
  );
  assert.deepEqual([proximo, actual].sort(ordenar).map((j) => j.id), ['actual', 'proximo']);
});

test('entre los que estan ahora, primero el que termina antes', () => {
  const largo = mapear(elemento({ id: 'largo' }));
  const corto = mapear(
    elemento({
      id: 'corto',
      promotions: {
        promotionalOffers: [{ promotionalOffers: [{ startDate: '2026-12-24T16:00:00.000Z', endDate: '2026-12-26T16:00:00.000Z' }] }],
      },
    }),
  );
  assert.deepEqual([largo, corto].sort(ordenar).map((j) => j.id), ['corto', 'largo']);
});

test('armarDatos devuelve el paquete completo, ordenado y con la fecha', () => {
  const feed = { data: { Catalog: { searchStore: { elements: [elemento(), elemento({ promotions: {} })] } } } };
  const datos = armarDatos(feed, new Date('2026-12-27T09:00:00.000Z'));
  assert.equal(datos.total, 1);
  assert.equal(datos.generado, '2026-12-27T09:00:00.000Z');
  assert.equal(datos.juegos.length, 1);
});

test('un feed vacio no rompe', () => {
  assert.deepEqual(armarDatos({}).juegos, []);
  assert.equal(armarDatos({}).total, 0);
});
