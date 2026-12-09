// Descarga elementos orbitales de NASA/JPL y los guarda como JSON estático en public/data/.
// Las APIs de JPL no envían cabeceras CORS, así que la app no puede consultarlas desde el navegador.
//   Horizons: elementos osculantes de planetas, lunas, enanos y cometas (series en el tiempo).
//   SBDB:     NEOs con H < 22 (cada uno con su época).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERIES, horizonsTargets } from '../src/data/catalog.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const salida = join(raiz, 'public', 'data');

const HORIZONS = 'https://ssd.jpl.nasa.gov/api/horizons.api';
const SBDB = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api';
const NEO_H_MAX = 22;

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const sig = (x, n = 9) => Number(Number(x).toPrecision(n));

async function pedirJson(url, intentos = 3) {
  let ultimo;
  for (let k = 0; k < intentos; k++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      ultimo = err;
      await dormir(1000 * (k + 1));
    }
  }
  throw ultimo;
}

/** Elementos heliocéntricos/planetocéntricos de un cuerpo: filas [jd, e, a, i, om, w, ma, n]. */
async function elementosHorizons(cuerpo) {
  const serie = SERIES[cuerpo.series];
  const params = new URLSearchParams({
    format: 'json',
    COMMAND: `'${cuerpo.horizons}'`,
    OBJ_DATA: "'NO'",
    MAKE_EPHEM: "'YES'",
    EPHEM_TYPE: "'ELEMENTS'",
    CENTER: `'${serie.center}'`,
    REF_PLANE: "'ECLIPTIC'",
    REF_SYSTEM: "'ICRF'",
    OUT_UNITS: "'AU-D'",
    CSV_FORMAT: "'YES'",
    TP_TYPE: "'ABSOLUTE'",
    START_TIME: `'${serie.start}'`,
    STOP_TIME: `'${serie.stop}'`,
    STEP_SIZE: `'${serie.step}'`,
  });
  const json = await pedirJson(`${HORIZONS}?${params}`);
  const texto = String(json.result ?? '');
  const ini = texto.indexOf('$$SOE');
  const fin = texto.indexOf('$$EOE');
  if (ini < 0 || fin < 0) {
    const motivo = texto.split('\n').filter((l) => l.trim()).slice(0, 6).join(' | ');
    throw new Error(`Horizons no devolvió efemérides para ${cuerpo.id} (${cuerpo.horizons}): ${motivo}`);
  }
  const filas = texto.slice(ini + 5, fin).trim().split('\n').map((linea) => {
    // JDTDB, fecha, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR
    const c = linea.split(',').map((s) => s.trim());
    const [jd, , ec, , inc, om, w, , n, ma, , a] = c;
    return [Number(jd), sig(ec), sig(a), sig(inc), sig(om), sig(w), sig(ma), sig(n)];
  });
  if (filas.length === 0 || filas.some((f) => f.some((v) => !Number.isFinite(v)))) {
    throw new Error(`Filas inválidas para ${cuerpo.id}`);
  }
  return filas;
}

/** "   433 Eros (A898 PA)" -> "433 Eros"; "(2019 AB)" sin nombre -> "2019 AB". */
function nombreLegible(fullName) {
  const s = String(fullName).trim();
  const m = s.match(/^(.*?)\s*\((.+)\)$/);
  if (!m) return s;
  return m[1].trim() || m[2].trim();
}

async function neos() {
  const campos = ['full_name', 'epoch', 'e', 'a', 'i', 'om', 'w', 'ma', 'n', 'H', 'diameter', 'pha'];
  const params = new URLSearchParams({
    fields: campos.join(','),
    'sb-group': 'neo',
    'sb-kind': 'a',
    'sb-cdata': JSON.stringify({ AND: [`H|LT|${NEO_H_MAX}`] }),
    'full-prec': '1',
  });
  const json = await pedirJson(`${SBDB}?${params}`, 3);
  if (!Array.isArray(json.data)) throw new Error(`SBDB respondió sin datos: ${JSON.stringify(json).slice(0, 200)}`);
  return json.data.map((r) => {
    const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
    return [
      nombreLegible(r[0]), num(r[1]), sig(r[2]), sig(r[3]), sig(r[4]), sig(r[5]), sig(r[6]), sig(r[7]),
      sig(r[8]), num(r[9]), num(r[10]), r[11] === 'Y' ? 1 : 0,
    ];
  });
}

const hoy = new Date().toISOString().slice(0, 10);
mkdirSync(salida, { recursive: true });

const cuerpos = {};
for (const c of horizonsTargets()) {
  process.stdout.write(`[horizons] ${c.id.padEnd(14)}`);
  const rows = await elementosHorizons(c);
  cuerpos[c.id] = { center: SERIES[c.series].center, rows };
  console.log(`${rows.length} filas`);
  await dormir(300);
}
writeFileSync(
  join(salida, 'ephemeris.json'),
  JSON.stringify({ source: 'NASA/JPL Horizons API', fetched: hoy, fields: ['jd', 'e', 'a', 'i', 'om', 'w', 'ma', 'n'], bodies: cuerpos }),
);

process.stdout.write('[sbdb] NEOs H<22 ... ');
const datos = await neos();
console.log(`${datos.length} objetos`);
writeFileSync(
  join(salida, 'neos.json'),
  JSON.stringify({
    source: 'NASA/JPL SBDB Query API',
    fetched: hoy,
    query: `NEO, H<${NEO_H_MAX}`,
    fields: ['name', 'epoch', 'e', 'a', 'i', 'om', 'w', 'ma', 'n', 'H', 'diameter', 'pha'],
    data: datos,
  }),
);
console.log(`Listo: ${Object.keys(cuerpos).length} cuerpos de Horizons, ${datos.length} NEOs. Archivos en public/data/`);
