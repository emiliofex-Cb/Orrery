// Fechas julianas y series de elementos osculantes (datos de JPL Horizons). Sin dependencias.
const DEG = Math.PI / 180;

export const JD_UNIX_EPOCH = 2440587.5;
export const jdFromDate = (date) => date.getTime() / 86400000 + JD_UNIX_EPOCH;
export const dateFromJd = (jd) => new Date((jd - JD_UNIX_EPOCH) * 86400000);

/**
 * Serie de elementos: rows = [[jd, e, a, i, om, w, ma, n], ...] (grados, UA, grados/día).
 * at(jd) usa la fila con época más cercana y propaga la anomalía media desde ella.
 */
export class ElementSeries {
  constructor(rows) {
    const n = rows.length;
    this.length = n;
    this.jd = new Float64Array(n);
    this.e = new Float64Array(n);
    this.a = new Float64Array(n);
    this.i = new Float64Array(n);
    this.om = new Float64Array(n);
    this.w = new Float64Array(n);
    this.ma = new Float64Array(n);
    this.n = new Float64Array(n);
    rows.forEach((r, k) => {
      this.jd[k] = r[0]; this.e[k] = r[1]; this.a[k] = r[2]; this.i[k] = r[3];
      this.om[k] = r[4]; this.w[k] = r[5]; this.ma[k] = r[6]; this.n[k] = r[7];
    });
    this.startJd = this.jd[0];
    this.endJd = this.jd[n - 1];
    this._result = { index: 0, el: { a: 0, e: 0, i: 0, node: 0, argPeri: 0 }, M: 0, epochJd: 0 };
  }

  inRange(jd) {
    return jd >= this.startJd && jd <= this.endJd;
  }

  /** Índice de la época más cercana (búsqueda binaria). */
  indexAt(jd) {
    let lo = 0, hi = this.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.jd[mid] <= jd) lo = mid; else hi = mid;
    }
    return Math.abs(jd - this.jd[lo]) <= Math.abs(this.jd[hi] - jd) ? lo : hi;
  }

  /** Devuelve (objeto reutilizado) { index, el, M, epochJd } con ángulos en radianes. */
  at(jd) {
    const k = this.indexAt(jd);
    const r = this._result;
    r.index = k;
    r.epochJd = this.jd[k];
    r.el.a = this.a[k];
    r.el.e = this.e[k];
    r.el.i = this.i[k] * DEG;
    r.el.node = this.om[k] * DEG;
    r.el.argPeri = this.w[k] * DEG;
    r.M = (this.ma[k] + this.n[k] * (jd - this.jd[k])) * DEG;
    return r;
  }

  /** Período en días de la fila más cercana. */
  periodDaysAt(jd) {
    return 360 / this.n[this.indexAt(jd)];
  }
}
