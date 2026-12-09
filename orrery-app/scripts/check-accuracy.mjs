// Compara las posiciones del orrery contra vectores de estado de JPL Horizons.
// Uso: npm run data:check   (sale con código 1 si algún cuerpo supera su umbral)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AU } from '../src/config.js';
import { orbitalPosition } from '../src/astro/kepler.js';
import { ElementSeries, jdFromDate } from '../src/astro/ephemeris.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const efem = JSON.parse(readFileSync(join(raiz, 'public', 'data', 'ephemeris.json'), 'utf8'));
const neos = JSON.parse(readFileSync(join(raiz, 'public', 'data', 'neos.json'), 'utf8'));
const DEG = Math.PI / 180;

const hoyJd = Math.floor(jdFromDate(new Date()) - 0.5) + 0.5;
const jdDe = (iso) => jdFromDate(new Date(`${iso}T00:00:00Z`));
const FECHAS = [['hoy', hoyJd], ['2030-06-01', jdDe('2030-06-01')], ['1990-01-01', jdDe('1990-01-01')]];

// Umbrales de error angular en grados por tipo de cuerpo.
const UMBRAL = { planeta: 0.05, enano: 0.05, cometa: 0.5, luna: 3, neo: 1 };

// [id, tipo, comando Horizons, centro, fechas permitidas]
const CUERPOS = [
  ['mercury', 'planeta', '199', '500@10'], ['venus', 'planeta', '299', '500@10'],
  ['earth', 'planeta', '399', '500@10'], ['mars', 'planeta', '499', '500@10'],
  ['jupiter', 'planeta', '599', '500@10'], ['saturn', 'planeta', '699', '500@10'],
  ['uranus', 'planeta', '799', '500@10'], ['neptune', 'planeta', '899', '500@10'],
  ['pluto', 'enano', '999', '500@10'], ['halley', 'cometa', 'DES=1P;CAP;', '500@10'],
  ['moon', 'luna', '301', '500@399', ['hoy', '2030-06-01']],
  ['io', 'luna', '501', '500@599', ['hoy', '2030-06-01']],
];
// Apophis pasa a 0.0002 UA de la Tierra en abril de 2029: su órbita cambia, no hay que comparar después.
const NEOS = [['433', 'Eros'], ['99942', 'Apophis', ['hoy']], ['101955', 'Bennu']];

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function vectorHorizons(comando, centro, jd) {
  const q = new URLSearchParams({
    format: 'json', COMMAND: `'${comando}'`, OBJ_DATA: "'NO'", MAKE_EPHEM: "'YES'", EPHEM_TYPE: "'VECTORS'",
    VEC_TABLE: "'1'", CENTER: `'${centro}'`, REF_PLANE: "'ECLIPTIC'", REF_SYSTEM: "'ICRF'", OUT_UNITS: "'AU-D'",
    CSV_FORMAT: "'YES'", TIME_TYPE: "'TDB'", START_TIME: `'JD ${jd}'`, STOP_TIME: `'JD ${jd + 1}'`, STEP_SIZE: "'1 d'",
  });
  for (let k = 0; k < 3; k++) {
    try {
      const res = await fetch(`https://ssd.jpl.nasa.gov/api/horizons.api?${q}`);
      const txt = String((await res.json()).result ?? '');
      const ini = txt.indexOf('$$SOE');
      if (ini < 0) throw new Error(txt.split('\n').filter((l) => l.trim()).slice(0, 4).join(' | '));
      const c = txt.slice(ini + 5).trim().split('\n')[0].split(',').map((s) => s.trim());
      return [Number(c[2]), Number(c[3]), Number(c[4])];
    } catch (err) {
      if (k === 2) throw new Error(`Horizons ${comando}: ${err.message}`);
      await dormir(1000);
    }
  }
}

// Posición de la app (ejes three) -> eclíptica.
const aEcliptica = (p) => [p.x / AU, -p.z / AU, p.y / AU];
const norma = (v) => Math.hypot(v[0], v[1], v[2]);
const angulo = (a, b) => {
  const c = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (norma(a) * norma(b));
  return Math.acos(Math.min(1, Math.max(-1, c))) / DEG;
};

function posicionApp(el, M) {
  const p = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  orbitalPosition(el, M, p);
  return aEcliptica(p);
}

const filas = [];
async function comparar(nombre, tipo, etiquetaFecha, esperado, obtenido) {
  const err = angulo(esperado, obtenido);
  const errR = Math.abs(norma(obtenido) - norma(esperado)) / norma(esperado);
  filas.push({ cuerpo: nombre, tipo, fecha: etiquetaFecha, 'error (°)': err.toFixed(4), 'error dist (%)': (errR * 100).toFixed(3),
    umbral: UMBRAL[tipo], ok: err < UMBRAL[tipo] ? 'sí' : 'NO' });
}

for (const [id, tipo, cmd, centro, permitidas] of CUERPOS) {
  const serie = new ElementSeries(efem.bodies[id].rows);
  for (const [etiqueta, jd] of FECHAS) {
    if (permitidas && !permitidas.includes(etiqueta)) continue;
    const s = serie.at(jd);
    await comparar(id, tipo, etiqueta, await vectorHorizons(cmd, centro, jd), posicionApp(s.el, s.M));
    await dormir(250);
  }
}

for (const [num, nombre, permitidas] of NEOS) {
  const fila = neos.data.find((r) => r[0].startsWith(`${num} `));
  if (!fila) { console.error(`NEO ${num} no está en neos.json`); process.exit(1); }
  const [, epoca, e, a, i, om, w, ma, n] = fila;
  const el = { a, e, i: i * DEG, node: om * DEG, argPeri: w * DEG };
  for (const [etiqueta, jd] of FECHAS) {
    if (Math.abs(jd - epoca) > 5 * 365.25) continue;
    if (permitidas && !permitidas.includes(etiqueta)) continue;
    await comparar(nombre, 'neo', etiqueta, await vectorHorizons(`${num};`, '500@10', jd), posicionApp(el, (ma + n * (jd - epoca)) * DEG));
    await dormir(250);
  }
}

console.table(filas);
const fallos = filas.filter((f) => f.ok === 'NO');
if (fallos.length) {
  console.error(`${fallos.length} comparación(es) superan el umbral.`);
  process.exit(1);
}
console.log(`OK: ${filas.length} comparaciones dentro de los umbrales.`);
