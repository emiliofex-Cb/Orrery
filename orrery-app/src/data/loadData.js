// Carga los JSON de NASA/JPL generados por scripts/fetch-nasa-data.mjs (se sirven como archivos estáticos).
async function fetchJson(path) {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!res.ok) throw new Error(`No se pudo cargar data/${path} (HTTP ${res.status}). ¿Ejecutaste npm run data:nasa?`);
  return res.json();
}

export async function loadData() {
  const [ephemeris, neos] = await Promise.all([fetchJson('ephemeris.json'), fetchJson('neos.json')]);
  return { ephemeris, neos };
}
