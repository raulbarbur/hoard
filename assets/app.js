/* ==========================================================================
   Juegos gratis de Epic — lógica de la página
   Sin dependencias, sin build. Los datos vienen de data/games.js (o
   data/games.json) que genera scripts/actualizar.mjs, y la biblioteca de
   data/library.json (o data/library.js) que genera scripts/legendary-a-library.mjs.
   ========================================================================== */

'use strict';

// ---------------------------------------------------------------------------
// ESTADOS DE TUS JUEGOS
// Para agregar uno nuevo: sumá una línea acá. No hay que tocar nada más.
// ---------------------------------------------------------------------------
const ESTADOS = [
  { id: 'pendiente',  nombre: 'Pendiente',  plural: 'pendientes',  color: '#8b8bff' },
  { id: 'jugando',    nombre: 'Jugando',    plural: 'jugando',     color: '#3ddc97' },
  { id: 'completado', nombre: 'Completado', plural: 'completados', color: '#ffb020' },
  { id: 'abandonado', nombre: 'Abandonado', plural: 'abandonados', color: '#8a8a99' },
];

// Estado que se le asigna a un juego que ya tenés y todavía no marcaste
const ESTADO_POR_DEFECTO = 'pendiente';

// ---------------------------------------------------------------------------
// ETIQUETAS DE EPIC
// Epic manda las etiquetas en inglés y con guiones bajos (OPEN_WORLD). Acá se
// traducen para mostrarlas. Si aparece una que no está en la lista, se muestra
// tal cual pero con formato lindo ("Rogue lite").
// ---------------------------------------------------------------------------
const ETIQUETAS = {
  ACTION: 'Acción',
  ADVENTURE: 'Aventura',
  RPG: 'RPG',
  OPEN_WORLD: 'Mundo abierto',
  INDIE: 'Indie',
  PLATFORMER: 'Plataformas',
  PUZZLE: 'Puzles',
  STRATEGY: 'Estrategia',
  SHOOTER: 'Shooter',
  FPS: 'FPS',
  SURVIVAL: 'Supervivencia',
  HORROR: 'Terror',
  STEALTH: 'Sigilo',
  SIMULATION: 'Simulación',
  SPACE_SIM: 'Simulación espacial',
  RACING: 'Carreras',
  SPORTS: 'Deportes',
  FIGHTING: 'Peleas',
  ROGUE_LITE: 'Roguelite',
  ROGUELIKE: 'Roguelike',
  METROIDVANIA: 'Metroidvania',
  TURN_BASED: 'Por turnos',
  '4X': '4X',
  CO_OP: 'Cooperativo',
  MULTIPLAYER: 'Multijugador',
  SINGLE_PLAYER: 'Un jugador',
  CASUAL: 'Casual',
  ATMOSPHERIC: 'Atmósfera',
  STORY_RICH: 'Narrativo',
  NARRATION: 'Narración',
  POINT_AND_CLICK: 'Point and click',
  SURVIVAL_CRAFTING: 'Supervivencia y crafteo',
  INVESTIGATION: 'Investigación',
  SUPERNATURAL: 'Sobrenatural',
  EXPLORATION: 'Exploración',
  SURVIVAL_HORROR: 'Terror y supervivencia',
  PHYSICS: 'Física',
  BUILDING: 'Construcción',
  CARD_GAME: 'Cartas',
  RHYTHM: 'Ritmo',
  PARTY: 'Party',
  MMO: 'MMO',
  VR: 'VR',
  FAMILY_FRIENDLY: 'Para toda la familia',
  MYSTERY: 'Misterio',
  COMEDY: 'Comedia',
  DRAMA: 'Drama',
  FANTASY: 'Fantasía',
  SCI_FI: 'Ciencia ficción',
  POST_APOCALYPTIC: 'Post apocalíptico',
  ZOMBIES: 'Zombis',
  PVP: 'PvP',
  PVE: 'PvE',
  SANDBOX: 'Sandbox',
  TOWER_DEFENSE: 'Tower defense',
  BULLET_HELL: 'Bullet hell',
  SOULS_LIKE: 'Soulslike',
  DUNGEON_CRAWLER: 'Dungeon crawler',
  CITY_BUILDER: 'Constructor de ciudades',
  MANAGEMENT: 'Gestión',
  TACTICAL: 'Táctico',
  WESTERN: 'Western',
  MEDIEVAL: 'Medieval',
  CYBERPUNK: 'Cyberpunk',
  DETECTIVE: 'Detective',
  RELAXING: 'Relajante',
  DIFFICULT: 'Difícil',
  EDUCATIONAL: 'Educativo',
};

/** Nombre lindo para una etiqueta de Epic. */
function nombreEtiqueta(id) {
  if (!id) return '';
  if (ETIQUETAS[id]) return ETIQUETAS[id];
  const texto = String(id).toLowerCase().replace(/_/g, ' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// ---------------------------------------------------------------------------
// Ajustes rápidos
// ---------------------------------------------------------------------------
const CONFIG = {
  archivoDatosJson: 'data/games.json',     // se usa solo si falta games.js
  archivoBiblioteca: 'data/library.json',  // tu biblioteca (opcional)
  claveEstados: 'epic-gratis:estados:v1',  // dónde se guardan tus estados
  claveBiblioteca: 'epic-gratis:biblioteca:v1', // tu biblioteca, guardada en este dispositivo
  claveSync: 'epic-gratis:estados:sync',        // cuándo se sincronizó por última vez
  locale: 'es-AR',
  monedaPorDefecto: 'USD',
  refrescoMs: 1000,                         // cada cuánto se actualiza la cuenta
};

/**
 * Dónde viven los estados para que se vean igual en todos los dispositivos.
 * Es un bucket público y gratuito de kvdb.io: la página lee y escribe sin
 * cuenta ni clave. Si el servicio no responde, manda el caché del navegador.
 */
const SINCRONIZACION = {
  almacen: 'https://jsonstorage.com/8X_tMjB6_H8LDf', // el documento compartido
  clave: 'Lx95luClv3R5AZgIA_G30rFxzfrePPoW',         // solo para escribir (leer es público)
  esperaMs: 1500,       // espera antes de mandar, para no escribir por click
  relecturaMs: 5 * 60 * 1000,
  refrescoDias: 7,      // si el documento no se toca hace una semana, lo reescribimos
  reintentosMs: [15000, 30000, 60000, 120000],
};

// ---------------------------------------------------------------------------
// Estado de la página
// ---------------------------------------------------------------------------
let pestania = 'gratis';   // gratis | biblioteca

// Filtros de la pestaña "Juegos gratis"
const filtros = {
  texto: '',
  oferta: 'todos',   // todos | actual | proximo
  precio: '',        // '' | 0-10 | 10-20 | 20-
  biblio: 'todas',   // todas | tiene | falta
  mio: 'todos',      // todos | <id de ESTADOS> | sin
  orden: 'cuenta',   // cuenta | precio | az
};

// Filtros de la pestaña "Biblioteca"
const filtrosBiblio = {
  texto: '',
  mio: 'todos',
  genero: '',        // '' = todos, o el id de una etiqueta de Epic
  plataforma: '',    // '' = todas, 'epic' o 'steam'
  orden: 'az',       // az | estado
};

let juegos = [];
let actualizado = null;
let biblioteca = null;        // Set con títulos normalizados, o null si no hay archivo
let bibliotecaItems = [];     // [{ titulo, clave }]
let misEstados = {};          // { "titulo normalizado": "jugando" | "" }
let cuentasEnPantalla = [];   // nodos cuyo texto se refresca cada segundo
let botonMenuAbierto = null;

const $ = (sel) => document.querySelector(sel);
const grilla = $('#grilla');
const vacio = $('#vacio');
const contador = $('#contador');
const grillaBiblio = $('#grillaBiblio');
const vacioBiblio = $('#vacioBiblio');
const contadorBiblio = $('#contadorBiblio');
const bibliotecaVacia = $('#bibliotecaVacia');
const notaBiblioteca = $('#notaBiblioteca');
const avisoImport = $('#avisoImport');
const barraBiblioteca = $('#barraBiblioteca');
const arribaBiblioteca = $('#arribaBiblioteca');
const avisoBiblioteca = $('#avisoBiblioteca');
const resumen = $('#resumen');
const pie = $('#pie');
const limpiar = $('#limpiar');
const limpiarBiblio = $('#limpiarBiblio');
const menu = $('#menu');
const selectMiEstado = $('#miEstado');
const selectMiEstadoBiblio = $('#miEstadoBiblio');
const selectGeneroBiblio = $('#generoBiblio');

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Minúsculas, sin acentos y sin signos, para comparar títulos. */
function normalizar(texto) {
  return (texto || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function escapar(texto) {
  return (texto || '').toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function aFecha(iso) {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

/** Estado de la oferta ahora mismo, calculado con las fechas. */
function estadoOferta(juego, ahora) {
  const desde = aFecha(juego.desde);
  const hasta = aFecha(juego.hasta);
  if (hasta !== null && ahora >= hasta) return 'terminado';
  if (desde !== null && ahora < desde) return 'proximo';
  return 'actual';
}

/** "2 d 4 h", "23 h 34 min", "5 min 12 s", "40 s". */
function duracion(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min ${s} s`;
  return `${s} s`;
}

function textoCuenta(juego, ahora) {
  const estado = estadoOferta(juego, ahora);
  if (estado === 'terminado') return 'Terminó';
  const objetivo = estado === 'actual' ? aFecha(juego.hasta) : aFecha(juego.desde);
  if (objetivo === null) return '';
  const verbo = estado === 'actual' ? 'Termina en' : 'Empieza en';
  return `${verbo} ${duracion(objetivo - ahora)}`;
}

function formatearPrecio(valor, moneda) {
  try {
    return new Intl.NumberFormat(CONFIG.locale, {
      style: 'currency',
      currency: moneda || CONFIG.monedaPorDefecto,
      minimumFractionDigits: 2,
    }).format(valor);
  } catch (e) {
    return `${moneda || ''} ${valor.toFixed(2)}`;
  }
}

function fechaHora(iso) {
  const t = aFecha(iso);
  if (t === null) return '';
  return new Date(t).toLocaleString(CONFIG.locale, {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/** "hoy 13:30", "ayer 13:30" o "20/12/2026 13:30". */
function cuandoSeActualizo(iso) {
  const t = aFecha(iso);
  if (t === null) return '';
  const ahora = new Date();
  const fecha = new Date(t);
  const mismoDia = (a, b) => a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  const hora = fecha.toLocaleTimeString(CONFIG.locale, { hour: '2-digit', minute: '2-digit' });
  if (mismoDia(fecha, ahora)) return `hoy ${hora}`;
  if (mismoDia(fecha, ayer)) return `ayer ${hora}`;
  return fechaHora(iso);
}

// ---------------------------------------------------------------------------
// Carga de datos
// ---------------------------------------------------------------------------

async function cargarDatos() {
  if (window.JUEGOS_EPIC && Array.isArray(window.JUEGOS_EPIC.juegos)) {
    return window.JUEGOS_EPIC;
  }
  // Plan B: leer el JSON (solo funciona servido por http, no con file://)
  try {
    const respuesta = await fetch(CONFIG.archivoDatosJson, { cache: 'no-store' });
    if (respuesta.ok) return await respuesta.json();
  } catch (e) {
    // seguimos al mensaje de error de abajo
  }
  return null;
}

/**
 * Biblioteca opcional: data/library.json (servido) o data/library.js (file://).
 * Si no existe o está vacía, la página funciona igual y la pestaña Biblioteca
 * muestra cómo generarla.
 */
async function cargarBiblioteca() {
  let datos = null;
  try {
    const respuesta = await fetch(CONFIG.archivoBiblioteca, { cache: 'no-store' });
    if (respuesta.ok) datos = await respuesta.json();
  } catch (e) {
    // file:// o archivo ausente: probamos con el .js
  }
  if (!datos) {
    datos = await new Promise((resolver) => {
      const script = document.createElement('script');
      script.src = CONFIG.archivoBiblioteca.replace(/\.json$/, '.js');
      script.onload = () => resolver(window.BIBLIOTECA_EPIC || []);
      script.onerror = () => resolver(null);
      document.body.appendChild(script);
    });
  }
  return normalizarBiblioteca(datos);
}

/** Devuelve { titulos: Set|null, items: [{titulo, clave}] }. */
function normalizarBiblioteca(datos) {
  const lista = Array.isArray(datos) ? datos : (datos && Array.isArray(datos.juegos) ? datos.juegos : []);
  const vistos = new Set();
  const items = [];

  for (const entrada of lista) {
    const titulo = typeof entrada === 'string'
      ? entrada
      : (entrada && (entrada.titulo || entrada.title)) || '';
    const clave = normalizar(titulo);
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);

    const datos = (entrada && typeof entrada === 'object') ? entrada : {};
    items.push({
      titulo: titulo.trim(),
      clave,
      imagen: datos.imagen || datos.image || '',
      etiquetas: Array.isArray(datos.etiquetas) ? datos.etiquetas.filter(Boolean) : [],
      desarrollador: datos.desarrollador || '',
      estado: typeof datos.estado === 'string' ? datos.estado : '',
      plataformas: plataformasDe(datos),
      appid: datos.appid || null,
      horas: Number(datos.horas) || 0,
    });
  }

  return { titulos: items.length ? vistos : null, items };
}

// ---------------------------------------------------------------------------
// La biblioteca vive en el dispositivo (localStorage), no en el repo
// ---------------------------------------------------------------------------
// El repo puede ser público (GitHub Pages con el plan gratis lo exige), así que
// la lista de juegos no se sube: se importa una vez en cada celular o PC.

function cargarBibliotecaDispositivo() {
  try {
    const crudo = localStorage.getItem(CONFIG.claveBiblioteca);
    if (!crudo) return null;
    const items = normalizarBiblioteca(JSON.parse(crudo)).items;
    return items.length ? items : null;
  } catch (e) {
    return null;
  }
}

function guardarBibliotecaDispositivo(items) {
  try {
    localStorage.setItem(CONFIG.claveBiblioteca, JSON.stringify({
      version: 1,
      guardado: new Date().toISOString(),
      juegos: items.map((juego) => ({
        titulo: juego.titulo,
        imagen: juego.imagen,
        etiquetas: juego.etiquetas,
        desarrollador: juego.desarrollador,
      })),
    }));
    return true;
  } catch (e) {
    return false; // sin espacio o navegador en modo privado
  }
}

/** Pone una lista de juegos en la página y refresca lo que depende de ella. */
function ponerBiblioteca(items) {
  bibliotecaItems = items;
  biblioteca = items.length ? new Set(items.map((juego) => juego.clave)) : null;
  const select = $('#biblioteca');
  if (select) {
    select.hidden = !biblioteca;
    if (biblioteca) select.value = filtros.biblio;
  }
  armarSelectGeneros();
  armarSelectPlataformas();
  renderTodo();
}

/** Plataformas de un juego de la biblioteca: ['epic'], ['steam'] o las dos. */
function plataformasDe(datos) {
  const lista = Array.isArray(datos && datos.plataformas)
    ? datos.plataformas
    : [(datos && datos.plataforma) || 'epic'];
  const orden = ['epic', 'steam'];
  return [...new Set(lista.filter(Boolean).map((p) => String(p).toLowerCase()))]
    .sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
}

const NOMBRE_PLATAFORMA = { epic: 'Epic', steam: 'Steam' };

function laTengo(juego) {
  if (!biblioteca) return null;
  return biblioteca.has(claveDe(juego));
}

function claveDe(juego) {
  return juego.clave || normalizar(juego.titulo);
}

/** Busca un juego por su clave, en la lista de gratis o en la biblioteca. */
function buscarJuego(clave) {
  return juegos.find((juego) => claveDe(juego) === clave)
    || bibliotecaItems.find((juego) => juego.clave === clave)
    || null;
}

// ---------------------------------------------------------------------------
// Mis estados (localStorage)
// ---------------------------------------------------------------------------

function cargarEstados() {
  try {
    const crudo = localStorage.getItem(CONFIG.claveEstados);
    if (!crudo) return {};
    const datos = JSON.parse(crudo);
    const mapa = (datos && datos.estados) ? datos.estados : datos;
    if (!mapa || typeof mapa !== 'object') return {};
    const limpio = {};
    for (const [clave, valor] of Object.entries(mapa)) {
      if (typeof valor === 'string') limpio[clave] = valor;
    }
    return limpio;
  } catch (e) {
    return {}; // localStorage bloqueado o JSON roto: arrancamos vacío
  }
}

function guardarEstados() {
  try {
    localStorage.setItem(CONFIG.claveEstados, JSON.stringify({ version: 1, estados: misEstados }));
  } catch (e) {
    // modo privado o sin espacio: la página sigue andando, sin guardar
  }
}

// ---------------------------------------------------------------------------
// Sincronización de los estados entre dispositivos
// ---------------------------------------------------------------------------
// El caché del navegador manda para mostrar; el almacén es lo que comparte.
// Si el almacén no responde, se sigue usando el caché y se reintenta solo.
// Dos dispositivos que cambian a la vez: gana el último cambio (por hora).

let sync = { ts: 0, pendiente: false, estado: 'inicio', reintento: 0 };
let temporizadorSubida = null;
let temporizadorReintento = null;

function leerSyncLocal() {
  try {
    const crudo = localStorage.getItem(CONFIG.claveSync);
    if (!crudo) return { ts: 0, pendiente: false };
    const datos = JSON.parse(crudo);
    return { ts: Number(datos && datos.ts) || 0, pendiente: Boolean(datos && datos.pendiente) };
  } catch (e) {
    return { ts: 0, pendiente: false };
  }
}

function guardarSyncLocal() {
  try {
    localStorage.setItem(CONFIG.claveSync, JSON.stringify({ ts: sync.ts, pendiente: sync.pendiente }));
  } catch (e) {
    // sin espacio: seguimos igual
  }
}

/** Solo lo que no es el estado inicial: así el almacén guarda poco. */
function estadosParaCompartir() {
  const salida = {};
  for (const [clave, valor] of Object.entries(misEstados)) {
    if (valor === '') { salida[clave] = ''; continue; }        // "sin estado" es un estado
    if (valor === ESTADO_POR_DEFECTO && biblioteca && biblioteca.has(clave)) continue; // el inicial
    salida[clave] = valor;
  }
  return salida;
}

/** Lee el documento compartido. Devuelve null si todavía no hay nada guardado. */
async function leerAlmacen() {
  const respuesta = await fetch(SINCRONIZACION.almacen, { cache: 'no-store' });
  if (respuesta.status === 404) return null;
  if (!respuesta.ok) throw new Error(`almacén ${respuesta.status}`);
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    const datos = JSON.parse(texto);
    return (datos && typeof datos === 'object') ? datos : null;
  } catch (e) {
    return null;
  }
}

function avisarSync(texto, tipo) {
  const nodo = $('#estadoSync');
  if (!nodo) return;
  nodo.textContent = texto;
  nodo.dataset.estado = tipo || '';
}

/** Sube el mapa completo al almacén (trozos + índice). */
async function subirEstados() {
  clearTimeout(temporizadorSubida);
  const estados = estadosParaCompartir();
  // Sin nada propio no se pisa lo que haya en el almacén
  if (!Object.keys(estados).length && !Object.keys(misEstados).length) return;
  const ts = sync.ts || Date.now();
  const cuerpo = JSON.stringify({ v: 1, ts, estados });

  try {
    const respuesta = await fetch(SINCRONIZACION.almacen, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Bin-Key': SINCRONIZACION.clave },
      body: cuerpo,
    });
    if (!respuesta.ok) throw new Error(`almacén ${respuesta.status}`);

    sync.pendiente = false;
    sync.estado = 'ok';
    sync.reintento = 0;
    guardarSyncLocal();
    avisarSync('Estados sincronizados entre dispositivos', 'ok');
  } catch (error) {
    sync.estado = 'sin-conexion';
    guardarSyncLocal();
    avisarSync('Sin conexión con el almacén: tus cambios quedan acá y se suben solos', 'sin-conexion');
    programarReintento();
  }
}

function programarSubida() {
  clearTimeout(temporizadorSubida);
  temporizadorSubida = setTimeout(subirEstados, SINCRONIZACION.esperaMs);
}

function programarReintento() {
  clearTimeout(temporizadorReintento);
  const espera = SINCRONIZACION.reintentosMs[Math.min(sync.reintento, SINCRONIZACION.reintentosMs.length - 1)];
  sync.reintento += 1;
  temporizadorReintento = setTimeout(() => sincronizar(), espera);
}

/** Lee el almacén: si hay algo más nuevo, lo adopta; si no, sube lo local. */
async function sincronizar() {
  if (!SINCRONIZACION.almacen) return;
  try {
    const remotoDoc = await leerAlmacen();

    if (!remotoDoc) {
      // No hay nada guardado (primera vez, o el documento venció): lo reescribimos
      if (Object.keys(misEstados).length) {
        sync.ts = sync.ts || Date.now();
        await subirEstados();
      } else {
        avisarSync('Estados sincronizados entre dispositivos', 'ok');
      }
      return;
    }

    const remotoTs = Math.min(Number(remotoDoc.ts) || 0, Date.now()); // una hora futura no manda
    const viejo = Date.now() - remotoTs > SINCRONIZACION.refrescoDias * 24 * 60 * 60 * 1000;

    // Si acá hay un cambio sin subir, gana ese: es el último que hizo una persona
    if (sync.pendiente) {
      await subirEstados();
      return;
    }

    const remoto = (remotoDoc.estados && typeof remotoDoc.estados === 'object') ? remotoDoc.estados : {};
    const remotoVacio = !Object.keys(remoto).length;
    const hayLocal = Object.keys(misEstados).length > 0;

    if (remotoTs > (sync.ts || 0) && !(remotoVacio && hayLocal)) {
      misEstados = remoto;
      sync.ts = remotoTs;
      sync.pendiente = false;
      guardarEstados();
      guardarSyncLocal();
      renderTodo();
      avisarSync('Estados sincronizados entre dispositivos', 'ok');
      return;
    }

    if ((sync.ts || 0) > remotoTs || (viejo && hayLocal)) {
      // `viejo` refresca el documento para que no venza por falta de uso
      await subirEstados();
      return;
    }

    avisarSync('Estados sincronizados entre dispositivos', 'ok');
  } catch (error) {
    sync.estado = 'sin-conexion';
    avisarSync('Sin conexión con el almacén: tus cambios quedan acá y se suben solos', 'sin-conexion');
    programarReintento();
  }
}

/** Estado que se muestra: el tuyo, o "pendiente" si el juego ya es tuyo. */
function estadoPropio(juego) {
  const clave = claveDe(juego);
  if (Object.prototype.hasOwnProperty.call(misEstados, clave)) {
    return misEstados[clave] || '';
  }
  if (laTengo(juego)) return ESTADO_POR_DEFECTO;
  return '';
}

function fichaEstado(id) {
  return ESTADOS.find((estado) => estado.id === id) || null;
}

function ponerEstado(juego, id) {
  misEstados[claveDe(juego)] = id || ''; // "" = sin estado (pisa el valor por defecto)
  guardarEstados();
  sync.ts = Date.now();
  sync.pendiente = true;
  guardarSyncLocal();
  programarSubida();
  renderTodo();
}

function botonEstadoHTML(juego) {
  const propio = estadoPropio(juego);
  const ficha = fichaEstado(propio);
  const clase = ficha ? 'estado' : 'estado estado--sin';
  const punto = `<span class="estado__punto" style="--color:${ficha ? ficha.color : '#4a4a58'}"></span>`;
  const texto = ficha ? escapar(ficha.nombre) : 'Sin estado';
  return `<button class="${clase}" type="button" data-estado-btn aria-haspopup="menu" aria-expanded="false">${punto}${texto}</button>`;
}

// ---------------------------------------------------------------------------
// Exportar / importar
// ---------------------------------------------------------------------------

function exportarTodo() {
  const salida = {
    version: 2,
    tipo: 'biblioteca-epic',
    exportado: new Date().toISOString(),
    total: bibliotecaItems.length,
    juegos: bibliotecaItems.map((juego) => ({
      titulo: juego.titulo,
      imagen: juego.imagen,
      etiquetas: juego.etiquetas,
      desarrollador: juego.desarrollador,
      estado: estadoPropio(juego) || '',
    })),
    estados: misEstados,
  };
  const blob = new Blob([JSON.stringify(salida, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  const fecha = new Date().toISOString().slice(0, 10);
  enlace.href = url;
  enlace.download = `biblioteca-epic-${fecha}.json`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Un solo botón Importar: acepta el library.json del script y un respaldo de estados. */
async function importarArchivo(archivo) {
  let datos;
  try {
    datos = JSON.parse(await archivo.text());
  } catch (e) {
    window.alert('No pude leer ese archivo. Tiene que ser el library.json que genera el script o el que bajaste con "Exportar".');
    return;
  }
  if (datos && Array.isArray(datos.juegos)) {
    importarBiblioteca(datos);
    return;
  }
  importarEstados(datos);
}

/** Carga una biblioteca completa (portadas, etiquetas y estados) en este dispositivo. */
function importarBiblioteca(datos) {
  const items = normalizarBiblioteca(datos).items;
  if (!items.length) {
    window.alert('Ese archivo no tiene juegos. Tiene que ser el library.json que genera scripts/legendary-a-library.mjs.');
    return;
  }

  const previos = bibliotecaItems.length;
  const pregunta = previos
    ? `Se va a reemplazar la biblioteca de este dispositivo (${previos} juegos) por la del archivo (${items.length} juegos). ¿Seguimos?`
    : `Se van a guardar ${items.length} juegos en este dispositivo. ¿Seguimos?`;
  if (!window.confirm(pregunta)) return;

  const guardada = guardarBibliotecaDispositivo(items);

  // Estados: los del respaldo y los que vienen en cada juego
  const delArchivo = {};
  if (datos.estados && typeof datos.estados === 'object' && !Array.isArray(datos.estados)) {
    for (const [clave, valor] of Object.entries(datos.estados)) {
      if (typeof valor === 'string') delArchivo[clave] = valor;
    }
  }
  for (const juego of items) {
    if (juego.estado) delArchivo[juego.clave] = juego.estado;
  }
  const limpios = {};
  for (const [clave, valor] of Object.entries(delArchivo)) {
    if (valor !== '' && !fichaEstado(valor)) continue; // estado desconocido: lo salteamos
    limpios[clave] = valor;
  }
  if (Object.keys(limpios).length) {
    misEstados = { ...misEstados, ...limpios };
    guardarEstados();
    sync.ts = Date.now();
    sync.pendiente = true;
    guardarSyncLocal();
  }

  ponerBiblioteca(items);
  if (sync.pendiente) programarSubida();
  mostrarAvisoImport(items.length, guardada);
}

/** Cartelito que confirma la importación y avisa que quedó en este dispositivo. */
function mostrarAvisoImport(cantidad, guardada) {
  const aviso = $('#avisoImport');
  if (!aviso) return;
  const texto = guardada
    ? `Listo: ${cantidad} ${cantidad === 1 ? 'juego cargado' : 'juegos cargados'}. Quedan guardados en este dispositivo.`
    : `Cargué ${cantidad} juegos, pero el navegador no los pudo guardar: al recargar se pierden.`;
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(mostrarAvisoImport.tiempo);
  mostrarAvisoImport.tiempo = setTimeout(() => { aviso.hidden = true; }, 9000);
}

async function importarEstados(datos) {
  try {
    const mapa = (datos && datos.estados) ? datos.estados : datos;
    if (!mapa || typeof mapa !== 'object' || Array.isArray(mapa)) throw new Error('formato');

    const limpio = {};
    for (const [clave, valor] of Object.entries(mapa)) {
      if (typeof valor !== 'string') continue;
      if (valor !== '' && !fichaEstado(valor)) continue; // estado desconocido: lo salteamos
      limpio[clave] = valor;
    }

    const cantidad = Object.keys(limpio).length;
    if (!cantidad) throw new Error('vacío');

    const reemplazar = window.confirm(
      `Se van a reemplazar tus estados actuales por ${cantidad} del archivo. ¿Seguimos?`,
    );
    if (!reemplazar) return;

    misEstados = limpio;
    guardarEstados();
    sync.ts = Date.now();
    sync.pendiente = true;
    guardarSyncLocal();
    programarSubida();
    renderTodo();
  } catch (e) {
    window.alert('No pude leer ese archivo. Tiene que ser el library.json que genera el script o el que bajaste con "Exportar".');
  }
}

// ---------------------------------------------------------------------------
// Filtros y orden — pestaña Juegos gratis
// ---------------------------------------------------------------------------

function coincidePrecio(juego) {
  if (!filtros.precio) return true;
  const valor = Number(juego.precioOriginal) || 0;
  if (filtros.precio === '20-') return valor > 20;
  const [min, max] = filtros.precio.split('-').map(Number);
  return valor >= min && valor <= max;
}

function coincideBiblioteca(juego) {
  if (filtros.biblio === 'todas' || !biblioteca) return true;
  const tiene = laTengo(juego);
  return filtros.biblio === 'tiene' ? tiene === true : tiene === false;
}

function coincideEstado(juego, valor) {
  if (valor === 'todos') return true;
  const propio = estadoPropio(juego);
  if (valor === 'sin') return propio === '';
  return propio === valor;
}

function filtrarGratis(ahora) {
  const buscado = normalizar(filtros.texto);
  return juegos.filter((juego) => {
    if (buscado && !normalizar(`${juego.titulo} ${juego.descripcion || ''}`).includes(buscado)) return false;
    if (filtros.oferta !== 'todos' && estadoOferta(juego, ahora) !== filtros.oferta) return false;
    if (!coincidePrecio(juego)) return false;
    if (!coincideBiblioteca(juego)) return false;
    if (!coincideEstado(juego, filtros.mio)) return false;
    return true;
  });
}

function ordenarGratis(lista, ahora) {
  const copia = lista.slice();
  const peso = { actual: 0, proximo: 1, terminado: 2 };
  if (filtros.orden === 'az') {
    return copia.sort((a, b) => a.titulo.localeCompare(b.titulo, CONFIG.locale));
  }
  if (filtros.orden === 'precio') {
    return copia.sort((a, b) => (Number(b.precioOriginal) || 0) - (Number(a.precioOriginal) || 0)
      || a.titulo.localeCompare(b.titulo, CONFIG.locale));
  }
  return copia.sort((a, b) => {
    const ea = estadoOferta(a, ahora);
    const eb = estadoOferta(b, ahora);
    if (peso[ea] !== peso[eb]) return peso[ea] - peso[eb];
    if (ea === 'terminado') return (aFecha(b.hasta) || 0) - (aFecha(a.hasta) || 0);
    const fa = ea === 'actual' ? aFecha(a.hasta) : aFecha(a.desde);
    const fb = eb === 'actual' ? aFecha(b.hasta) : aFecha(b.desde);
    return (fa || 0) - (fb || 0);
  });
}

function hayFiltrosGratis() {
  return Boolean(filtros.texto) || filtros.oferta !== 'todos'
    || Boolean(filtros.precio) || filtros.biblio !== 'todas' || filtros.mio !== 'todos';
}

// ---------------------------------------------------------------------------
// Filtros y orden — pestaña Biblioteca
// ---------------------------------------------------------------------------

function filtrarBiblioteca() {
  const buscado = normalizar(filtrosBiblio.texto);
  return bibliotecaItems.filter((juego) => {
    if (buscado && !normalizar(juego.titulo).includes(buscado)) return false;
    if (!coincideEstado(juego, filtrosBiblio.mio)) return false;
    if (filtrosBiblio.genero && !(juego.etiquetas || []).includes(filtrosBiblio.genero)) return false;
    if (!coincidePlataforma(juego)) return false;
    return true;
  });
}

function ordenarBiblioteca(lista) {
  const copia = lista.slice();
  if (filtrosBiblio.orden === 'estado') {
    const peso = (juego) => {
      const ficha = fichaEstado(estadoPropio(juego));
      return ficha ? ESTADOS.findIndex((estado) => estado.id === ficha.id) : ESTADOS.length;
    };
    return copia.sort((a, b) => peso(a) - peso(b) || a.titulo.localeCompare(b.titulo, CONFIG.locale));
  }
  return copia.sort((a, b) => a.titulo.localeCompare(b.titulo, CONFIG.locale));
}

function coincidePlataforma(juego) {
  if (!filtrosBiblio.plataforma) return true;
  return plataformasDe(juego).includes(filtrosBiblio.plataforma);
}

function hayFiltrosBiblio() {
  return Boolean(filtrosBiblio.texto) || filtrosBiblio.mio !== 'todos' || Boolean(filtrosBiblio.genero);
}

// ---------------------------------------------------------------------------
// Render — pestaña Juegos gratis
// ---------------------------------------------------------------------------

function tarjetaHTML(juego, ahora) {
  const oferta = estadoOferta(juego, ahora);
  const etiquetas = { actual: 'Ahora', proximo: 'Próximo', terminado: 'Terminó' };
  const precio = Number(juego.precioOriginal) || 0;
  const precioHTML = precio > 0
    ? `<del>${escapar(formatearPrecio(precio, juego.moneda))}</del> <span class="gratis">Gratis</span>`
    : '<span class="gratis">Gratis</span>';

  // Marca de biblioteca: si ya lo tenés o no
  const tiene = laTengo(juego);
  const marca = tiene === null ? '' : (tiene ? 'Ya lo tenés' : 'Te falta reclamar');
  const marcaClase = tiene ? 'tiene' : 'falta';
  // En la portada se ve en escritorio; en celular va abajo del precio, porque
  // la portada es angosta y los dos carteles se pisarían.
  const biblioHTML = marca
    ? `<span class="insignia insignia--${marcaClase} insignia--portada">${marca}</span>`
    : '';
  const marcaHTML = marca
    ? `<p class="marca-biblio marca-biblio--${marcaClase}">${marca}</p>`
    : '';

  const imagen = juego.imagen
    ? `<img src="${escapar(juego.imagen)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`
    : '';

  const enlace = juego.tienda
    ? `<a class="ver" href="${escapar(juego.tienda)}" target="_blank" rel="noopener">Ver en Epic →</a>`
    : '';

  const descripcion = juego.descripcion
    ? `<p class="desc">${escapar(juego.descripcion)}</p>`
    : '';

  const chipsEtiquetas = etiquetasHTML(juego.etiquetas, 3);
  const etiquetasTarjeta = chipsEtiquetas ? `<p class="etiquetas">${chipsEtiquetas}</p>` : '';

  return `
    <article class="tarjeta tarjeta--${oferta}" data-clave="${escapar(claveDe(juego))}">
      <div class="tarjeta__media">
        ${imagen}
        <span class="insignia insignia--${oferta}">${etiquetas[oferta]}</span>
        ${biblioHTML}
      </div>
      <div class="cuerpo">
        <h2 class="titulo">${escapar(juego.titulo)}</h2>
        ${etiquetasTarjeta}
        ${descripcion}
        <p class="precio">${precioHTML}</p>
        ${marcaHTML}
        <div class="fila-cuenta">
          <span class="punto" aria-hidden="true"></span>
          <span data-cuenta>${escapar(textoCuenta(juego, ahora))}</span>
        </div>
        <div class="fila-pie">
          ${botonEstadoHTML(juego)}
          ${enlace}
        </div>
      </div>
    </article>`;
}

function renderGratis() {
  const ahora = Date.now();
  const visibles = ordenarGratis(filtrarGratis(ahora), ahora);

  grilla.innerHTML = visibles.map((juego) => tarjetaHTML(juego, ahora)).join('');
  vacio.hidden = visibles.length > 0;

  // Guardamos los nodos de la cuenta regresiva para refrescarlos sin re-renderizar
  cuentasEnPantalla = visibles.map((juego, indice) => ({
    juego,
    estado: estadoOferta(juego, ahora),
    nodo: grilla.children[indice] ? grilla.children[indice].querySelector('[data-cuenta]') : null,
  })).filter((item) => item.nodo);

  const total = juegos.length;
  contador.textContent = hayFiltrosGratis()
    ? `${visibles.length} de ${total} ${total === 1 ? 'juego' : 'juegos'}`
    : `${total} ${total === 1 ? 'juego' : 'juegos'}`;

  limpiar.hidden = !hayFiltrosGratis();
  avisoBiblioteca.hidden = Boolean(biblioteca);
}

function resumenGratis() {
  const ahora = Date.now();
  const actuales = juegos.filter((j) => estadoOferta(j, ahora) === 'actual').length;
  const proximos = juegos.filter((j) => estadoOferta(j, ahora) === 'proximo').length;
  const partes = [`${actuales} ${actuales === 1 ? 'disponible ahora' : 'disponibles ahora'}`];
  if (proximos) partes.push(`${proximos} por venir`);
  if (actualizado) partes.push(`actualizado ${cuandoSeActualizo(actualizado)}`);
  resumen.textContent = partes.join(' · ');
}

// ---------------------------------------------------------------------------
// Render — pestaña Biblioteca
// ---------------------------------------------------------------------------

/** Primeras letras, para cuando no hay portada. */
function iniciales(titulo) {
  const palabras = (titulo || '').trim().split(/\s+/).filter(Boolean);
  return palabras.slice(0, 2).map((palabra) => palabra[0]).join('').toUpperCase() || '?';
}

/** Un tono estable a partir del título, para que cada juego sin portada tenga el suyo. */
function tonoDe(clave) {
  let hash = 0;
  for (let i = 0; i < clave.length; i += 1) hash = (hash * 31 + clave.charCodeAt(i)) % 360;
  return hash;
}

function etiquetasHTML(lista, maximo) {
  const etiquetas = (lista || []).slice(0, maximo);
  if (!etiquetas.length) return '';
  return etiquetas.map((id) => `<span class="etiqueta">${escapar(nombreEtiqueta(id))}</span>`).join('');
}

function filaBibliotecaHTML(juego) {
  const portada = juego.imagen
    ? `<img src="${escapar(juego.imagen)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`
    : '';
  const etiquetas = etiquetasHTML(juego.etiquetas, 3);

  return `
    <article class="juego" data-clave="${escapar(juego.clave)}">
      <div class="juego__portada" style="--tono:${tonoDe(juego.clave)}">
        <span class="juego__iniciales" aria-hidden="true">${escapar(iniciales(juego.titulo))}</span>
        ${portada}
      </div>
      <div class="juego__datos">
        <h2 class="juego__titulo">${escapar(juego.titulo)}</h2>
        <p class="juego__meta">${plataformasHTML(juego)}${horasHTML(juego)}</p>
        ${etiquetas ? `<p class="juego__etiquetas">${etiquetas}</p>` : ''}
      </div>
      ${botonEstadoHTML(juego)}
    </article>`;
}

/** Distintivo de plataforma: Epic, Steam, o las dos. */
function plataformasHTML(juego) {
  return plataformasDe(juego)
    .map((p) => `<span class="plataforma plataforma--${escapar(p)}">${escapar(NOMBRE_PLATAFORMA[p] || p)}</span>`)
    .join('');
}

/** Horas jugadas, solo cuando Steam las trae. */
function horasHTML(juego) {
  if (!juego.horas) return '';
  const horas = juego.horas >= 100 ? Math.round(juego.horas) : Math.round(juego.horas * 10) / 10;
  return `<span class="horas">${horas.toLocaleString(CONFIG.locale)} h</span>`;
}

function renderBiblioteca() {
  const hayBiblioteca = bibliotecaItems.length > 0;
  bibliotecaVacia.hidden = hayBiblioteca;
  grillaBiblio.hidden = !hayBiblioteca;

  if (notaBiblioteca) notaBiblioteca.hidden = !hayBiblioteca;

  if (!hayBiblioteca) {
    grillaBiblio.innerHTML = '';
    vacioBiblio.hidden = true;
    contadorBiblio.textContent = '';
    limpiarBiblio.hidden = true;
    barraBiblioteca.hidden = true;
    arribaBiblioteca.hidden = true;
    return;
  }
  barraBiblioteca.hidden = false;
  arribaBiblioteca.hidden = false;

  const visibles = ordenarBiblioteca(filtrarBiblioteca());
  grillaBiblio.innerHTML = visibles.map(filaBibliotecaHTML).join('');
  vacioBiblio.hidden = visibles.length > 0;

  const total = bibliotecaItems.length;
  contadorBiblio.textContent = hayFiltrosBiblio()
    ? `${visibles.length} de ${total} ${total === 1 ? 'juego' : 'juegos'}`
    : `${total} ${total === 1 ? 'juego' : 'juegos'}`;

  limpiarBiblio.hidden = !hayFiltrosBiblio();
}

function resumenBiblioteca() {
  if (!bibliotecaItems.length) {
    resumen.textContent = 'Tu biblioteca todavía no está cargada.';
    return;
  }
  const conteo = new Map();
  for (const juego of bibliotecaItems) {
    const propio = estadoPropio(juego) || 'sin';
    conteo.set(propio, (conteo.get(propio) || 0) + 1);
  }
  const partes = [];
  for (const estado of ESTADOS) {
    const cuantos = conteo.get(estado.id) || 0;
    if (!cuantos) continue;
    const etiqueta = cuantos === 1 ? estado.nombre : (estado.plural || estado.nombre);
    partes.push(`${cuantos} ${etiqueta.toLowerCase()}`);
  }
  const sinEstado = conteo.get('sin') || 0;
  if (sinEstado) partes.push(`${sinEstado} sin estado`);
  if (!partes.length) partes.push(`${bibliotecaItems.length} juegos`);
  resumen.textContent = partes.join(' · ');
}

// ---------------------------------------------------------------------------
// Render general
// ---------------------------------------------------------------------------

function renderTodo() {
  cerrarMenu();
  renderGratis();
  renderBiblioteca();

  if (pestania === 'biblioteca') resumenBiblioteca();
  else resumenGratis();

  pie.textContent = `Datos: Epic Games Store${actualizado ? ` · última actualización ${fechaHora(actualizado)}` : ''}`;
  sincronizarURL();
}

/** Refresca solo los textos de cuenta regresiva; re-renderiza si cambió un estado. */
function tick() {
  const ahora = Date.now();
  let cambioDeEstado = false;
  for (const item of cuentasEnPantalla) {
    const estado = estadoOferta(item.juego, ahora);
    if (estado !== item.estado) { cambioDeEstado = true; break; }
    const texto = textoCuenta(item.juego, ahora);
    if (item.nodo.textContent !== texto) item.nodo.textContent = texto;
  }
  if (cambioDeEstado) renderTodo();
}

// ---------------------------------------------------------------------------
// Pestañas
// ---------------------------------------------------------------------------

function mostrarPestania(nueva) {
  pestania = nueva === 'biblioteca' ? 'biblioteca' : 'gratis';
  document.querySelectorAll('[data-pestania]').forEach((boton) => {
    boton.setAttribute('aria-selected', String(boton.dataset.pestania === pestania));
  });
  $('#panel-gratis').hidden = pestania !== 'gratis';
  $('#panel-biblioteca').hidden = pestania !== 'biblioteca';
  cerrarMenu();
  renderTodo();
}

// ---------------------------------------------------------------------------
// Menú de estados
// ---------------------------------------------------------------------------

function abrirMenu(boton, juego) {
  const actual = estadoPropio(juego);

  const opciones = ESTADOS.map((estado) => `
    <button type="button" role="menuitemradio" aria-checked="${actual === estado.id}" data-elegir="${estado.id}">
      <span class="menu__punto" style="--color:${estado.color}"></span>${escapar(estado.nombre)}
    </button>`).join('');

  menu.innerHTML = `${opciones}
    <div class="menu__sep"></div>
    <button type="button" role="menuitemradio" aria-checked="${actual === ''}" data-elegir="">
      <span class="menu__punto" style="--color:#4a4a58"></span>Sin estado
    </button>`;

  menu.dataset.clave = claveDe(juego);
  menu.dataset.abierto = 'true';
  menu.style.left = '0px';
  menu.style.top = '0px';

  // Ubicarlo debajo del botón, sin salirse de la pantalla
  const cajaBoton = boton.getBoundingClientRect();
  const cajaMenu = menu.getBoundingClientRect();
  let izquierda = Math.min(cajaBoton.left, window.innerWidth - cajaMenu.width - 8);
  izquierda = Math.max(8, izquierda);
  let arriba = cajaBoton.bottom + 6;
  if (arriba + cajaMenu.height > window.innerHeight - 8) {
    arriba = Math.max(8, cajaBoton.top - cajaMenu.height - 6);
  }
  menu.style.left = `${izquierda}px`;
  menu.style.top = `${arriba}px`;

  boton.setAttribute('aria-expanded', 'true');
  botonMenuAbierto = boton;
}

function cerrarMenu() {
  menu.dataset.abierto = 'false';
  if (botonMenuAbierto) {
    botonMenuAbierto.setAttribute('aria-expanded', 'false');
    botonMenuAbierto = null;
  }
}

function conectarMenu() {
  // Abrir desde cualquier tarjeta o fila (las dos pestañas)
  const abrir = (evento) => {
    const boton = evento.target.closest('[data-estado-btn]');
    if (!boton) return;
    evento.stopPropagation();
    const clave = boton.closest('[data-clave]')?.dataset.clave;
    const juego = clave ? buscarJuego(clave) : null;
    if (!juego) return;
    if (botonMenuAbierto === boton) { cerrarMenu(); return; }
    abrirMenu(boton, juego);
  };
  grilla.addEventListener('click', abrir);
  grillaBiblio.addEventListener('click', abrir);

  // Elegir una opción
  menu.addEventListener('click', (evento) => {
    const opcion = evento.target.closest('[data-elegir]');
    if (!opcion) return;
    evento.stopPropagation();
    const juego = buscarJuego(menu.dataset.clave);
    if (juego) ponerEstado(juego, opcion.dataset.elegir);
  });

  // Cerrar al tocar afuera, con Escape o al mover la página
  document.addEventListener('click', (evento) => {
    if (menu.dataset.abierto !== 'true') return;
    if (menu.contains(evento.target)) return;
    if (evento.target.closest('[data-estado-btn]')) return;
    cerrarMenu();
  });
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrarMenu();
  });
  window.addEventListener('scroll', () => cerrarMenu(), { passive: true });
  window.addEventListener('resize', () => cerrarMenu());
}

// ---------------------------------------------------------------------------
// URL: pestaña y filtros quedan en el link (?tab=biblioteca&q=dungeon)
// ---------------------------------------------------------------------------

function leerURL() {
  let params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { return; }

  if (params.get('tab') === 'biblioteca') pestania = 'biblioteca';

  const q = params.get('q');
  const oferta = params.get('oferta');
  const precio = params.get('precio');
  const biblio = params.get('biblio');
  const mio = params.get('mio');
  const orden = params.get('orden');

  if (pestania === 'biblioteca') {
    if (q) filtrosBiblio.texto = q;
    if (mio === 'sin' || ESTADOS.some((estado) => estado.id === mio)) filtrosBiblio.mio = mio;
    if (['az', 'estado'].includes(orden)) filtrosBiblio.orden = orden;
    const genero = params.get('genero');
    if (genero) filtrosBiblio.genero = genero;
    const plataforma = params.get('plataforma');
    if (['epic', 'steam'].includes(plataforma)) filtrosBiblio.plataforma = plataforma;
    return;
  }

  if (q) filtros.texto = q;
  if (['actual', 'proximo', 'todos'].includes(oferta)) filtros.oferta = oferta;
  if (['0-10', '10-20', '20-'].includes(precio)) filtros.precio = precio;
  if (['tiene', 'falta', 'todas'].includes(biblio)) filtros.biblio = biblio;
  if (mio === 'sin' || ESTADOS.some((estado) => estado.id === mio)) filtros.mio = mio;
  if (['cuenta', 'precio', 'az'].includes(orden)) filtros.orden = orden;
}

function sincronizarURL() {
  const params = new URLSearchParams();
  if (pestania === 'biblioteca') {
    params.set('tab', 'biblioteca');
    if (filtrosBiblio.texto) params.set('q', filtrosBiblio.texto);
    if (filtrosBiblio.mio !== 'todos') params.set('mio', filtrosBiblio.mio);
    if (filtrosBiblio.genero) params.set('genero', filtrosBiblio.genero);
    if (filtrosBiblio.plataforma) params.set('plataforma', filtrosBiblio.plataforma);
    if (filtrosBiblio.orden !== 'az') params.set('orden', filtrosBiblio.orden);
  } else {
    if (filtros.texto) params.set('q', filtros.texto);
    if (filtros.oferta !== 'todos') params.set('oferta', filtros.oferta);
    if (filtros.precio) params.set('precio', filtros.precio);
    if (filtros.biblio !== 'todas') params.set('biblio', filtros.biblio);
    if (filtros.mio !== 'todos') params.set('mio', filtros.mio);
    if (filtros.orden !== 'cuenta') params.set('orden', filtros.orden);
  }
  const query = params.toString();
  try {
    history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
  } catch (e) {
    // file:// en algunos navegadores no permite tocar el historial
  }
}

// ---------------------------------------------------------------------------
// Controles
// ---------------------------------------------------------------------------

/** El filtro por plataforma aparece solo si hay más de una en la biblioteca. */
function armarSelectPlataformas() {
  const select = $('#plataformaBiblio');
  if (!select) return;
  const presentes = new Set();
  for (const juego of bibliotecaItems) {
    for (const plataforma of plataformasDe(juego)) presentes.add(plataforma);
  }
  const opciones = [...presentes].sort();
  select.innerHTML = '<option value="">Todas las plataformas</option>'
    + opciones.map((p) => `<option value="${escapar(p)}">${escapar(NOMBRE_PLATAFORMA[p] || p)}</option>`).join('');
  const mostrar = opciones.length > 1;
  select.hidden = !mostrar;
  if (!mostrar) filtrosBiblio.plataforma = '';
  select.value = filtrosBiblio.plataforma;
}

/** El filtro por género se arma con las etiquetas que realmente tiene la biblioteca. */
function armarSelectGeneros() {
  const conteo = new Map();
  for (const juego of bibliotecaItems) {
    for (const etiqueta of juego.etiquetas || []) {
      conteo.set(etiqueta, (conteo.get(etiqueta) || 0) + 1);
    }
  }

  const ordenadas = [...conteo.entries()]
    .sort((a, b) => b[1] - a[1] || nombreEtiqueta(a[0]).localeCompare(nombreEtiqueta(b[0]), CONFIG.locale))
    .slice(0, 14)
    .map(([id]) => id);

  selectGeneroBiblio.innerHTML = '<option value="">Todos los géneros</option>'
    + ordenadas.map((id) => `<option value="${escapar(id)}">${escapar(nombreEtiqueta(id))}</option>`).join('');

  selectGeneroBiblio.hidden = ordenadas.length === 0;
  if (filtrosBiblio.genero && !ordenadas.includes(filtrosBiblio.genero)) {
    filtrosBiblio.genero = '';
  }
  selectGeneroBiblio.value = filtrosBiblio.genero;
}

function armarSelectsEstados() {
  const opciones = ESTADOS.map((estado) => `<option value="${estado.id}">${escapar(estado.nombre)}</option>`).join('');
  const todas = `<option value="todos">Todos los estados</option>${opciones}<option value="sin">Sin estado</option>`;
  selectMiEstado.innerHTML = todas;
  selectMiEstadoBiblio.innerHTML = todas;
}

function conectarControles() {
  // Pestañas
  document.querySelectorAll('[data-pestania]').forEach((boton) => {
    boton.addEventListener('click', () => mostrarPestania(boton.dataset.pestania));
  });
  $('#irBiblioteca').addEventListener('click', () => mostrarPestania('biblioteca'));

  // --- Pestaña Juegos gratis
  const buscador = $('#buscador');
  buscador.value = filtros.texto;
  buscador.addEventListener('input', () => {
    filtros.texto = buscador.value;
    renderTodo();
  });

  document.querySelectorAll('[data-oferta]').forEach((boton) => {
    boton.addEventListener('click', () => {
      filtros.oferta = boton.dataset.oferta;
      document.querySelectorAll('[data-oferta]').forEach((otro) => {
        otro.setAttribute('aria-pressed', String(otro === boton));
      });
      renderTodo();
    });
    boton.setAttribute('aria-pressed', String(boton.dataset.oferta === filtros.oferta));
  });

  const selectPrecio = $('#precio');
  selectPrecio.value = filtros.precio;
  selectPrecio.addEventListener('change', () => {
    filtros.precio = selectPrecio.value;
    renderTodo();
  });

  const selectBiblioteca = $('#biblioteca');
  selectBiblioteca.value = filtros.biblio;
  selectBiblioteca.addEventListener('change', () => {
    filtros.biblio = selectBiblioteca.value;
    renderTodo();
  });

  selectMiEstado.value = filtros.mio;
  selectMiEstado.addEventListener('change', () => {
    filtros.mio = selectMiEstado.value;
    renderTodo();
  });

  const selectOrden = $('#orden');
  selectOrden.value = filtros.orden;
  selectOrden.addEventListener('change', () => {
    filtros.orden = selectOrden.value;
    renderTodo();
  });

  limpiar.addEventListener('click', () => {
    filtros.texto = '';
    filtros.oferta = 'todos';
    filtros.precio = '';
    filtros.biblio = 'todas';
    filtros.mio = 'todos';
    buscador.value = '';
    selectPrecio.value = '';
    selectBiblioteca.value = 'todas';
    selectMiEstado.value = 'todos';
    document.querySelectorAll('[data-oferta]').forEach((boton) => {
      boton.setAttribute('aria-pressed', String(boton.dataset.oferta === 'todos'));
    });
    renderTodo();
  });

  // --- Pestaña Biblioteca
  const buscadorBiblio = $('#buscadorBiblio');
  buscadorBiblio.value = filtrosBiblio.texto;
  buscadorBiblio.addEventListener('input', () => {
    filtrosBiblio.texto = buscadorBiblio.value;
    renderTodo();
  });

  selectMiEstadoBiblio.value = filtrosBiblio.mio;
  selectMiEstadoBiblio.addEventListener('change', () => {
    filtrosBiblio.mio = selectMiEstadoBiblio.value;
    renderTodo();
  });

  selectGeneroBiblio.addEventListener('change', () => {
    filtrosBiblio.genero = selectGeneroBiblio.value;
    renderTodo();
  });

  const selectOrdenBiblio = $('#ordenBiblio');
  selectOrdenBiblio.value = filtrosBiblio.orden;
  selectOrdenBiblio.addEventListener('change', () => {
    filtrosBiblio.orden = selectOrdenBiblio.value;
    renderTodo();
  });

  const selectPlataforma = $('#plataformaBiblio');
  if (selectPlataforma) {
    selectPlataforma.value = filtrosBiblio.plataforma;
    selectPlataforma.addEventListener('change', () => {
      filtrosBiblio.plataforma = selectPlataforma.value;
      renderTodo();
    });
  }

  limpiarBiblio.addEventListener('click', () => {
    filtrosBiblio.texto = '';
    filtrosBiblio.mio = 'todos';
    filtrosBiblio.genero = '';
    filtrosBiblio.plataforma = '';
    buscadorBiblio.value = '';
    selectMiEstadoBiblio.value = 'todos';
    selectGeneroBiblio.value = '';
    if ($('#plataformaBiblio')) $('#plataformaBiblio').value = '';
    renderTodo();
  });

  // --- Exportar / importar (los botones de las dos pestañas)
  document.querySelectorAll('[data-exportar]').forEach((boton) => {
    boton.addEventListener('click', exportarTodo);
  });
  document.querySelectorAll('[data-importar]').forEach((boton) => {
    boton.addEventListener('click', () => $('#archivoEstados').click());
  });
  $('#archivoEstados').addEventListener('change', (evento) => {
    const archivo = evento.target.files && evento.target.files[0];
    if (archivo) importarArchivo(archivo);
    evento.target.value = ''; // permite volver a elegir el mismo archivo
  });
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------

async function iniciar() {
  const datos = await cargarDatos();
  if (!datos || !Array.isArray(datos.juegos)) {
    resumen.textContent = 'No se pudieron leer los datos.';
    vacio.hidden = false;
    vacio.textContent = 'No se pudieron leer los datos. Revisá que exista data/games.js.';
    return;
  }

  juegos = datos.juegos;
  actualizado = datos.actualizado || null;
  misEstados = cargarEstados();
  const syncLocal = leerSyncLocal();
  sync.ts = syncLocal.ts;
  sync.pendiente = syncLocal.pendiente;

  // El filtro por precio solo aparece si algún juego trae precio original
  if (juegos.some((j) => Number(j.precioOriginal) > 0)) {
    $('#precio').hidden = false;
  }

  armarSelectsEstados();
  leerURL();
  conectarControles();
  conectarMenu();
  mostrarPestania(pestania);

  setInterval(tick, CONFIG.refrescoMs);

  // La biblioteca se carga después, sin bloquear el resto de la página.
  // Manda la del dispositivo; si no hay, se usa la del repo (vacía por defecto).
  let items = cargarBibliotecaDispositivo();
  if (!items) {
    const delRepo = await cargarBiblioteca();
    items = delRepo.items;
  }
  ponerBiblioteca(items);

  // Sincronización entre dispositivos: al abrir, al volver a la pestaña y cada tanto
  avisarSync('Estados sincronizados entre dispositivos', 'ok');
  sincronizar();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sincronizar();
  });
  window.addEventListener('online', () => sincronizar());
  setInterval(() => {
    if (document.visibilityState === 'visible') sincronizar();
  }, SINCRONIZACION.relecturaMs);
}

iniciar();
