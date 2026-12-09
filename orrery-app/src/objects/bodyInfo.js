// Datos para el InfoPanel de un cuerpo con serie de elementos de Horizons.
export function seriesInfo(body, series, jd) {
  const k = series.indexAt(jd);
  return {
    name: body.id,
    nombreEs: body.nombreEs,
    a: series.a[k],
    e: series.e[k],
    i: series.i[k],
    periodDays: 360 / series.n[k],
    diameterKm: body.diameterKm,
    epochJd: series.jd[k],
    source: 'JPL Horizons',
  };
}
