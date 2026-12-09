// Mecánica orbital: única implementación de la ecuación de Kepler del proyecto.
import { AU } from '../config.js';

const TWO_PI = Math.PI * 2;

/** Resuelve E - e·sinE = M con Newton. Robusto para e cercano a 1 (cometas). */
export function solveKepler(M, e) {
  // Normaliza M a (-π, π].
  let m = M % TWO_PI;
  if (m > Math.PI) m -= TWO_PI;
  else if (m <= -Math.PI) m += TWO_PI;

  let E = e < 0.8 ? m : (m >= 0 ? Math.PI : -Math.PI);
  for (let k = 0; k < 30; k++) {
    const dE = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-12) break;
  }
  return E;
}

// Perifocal (xp, yp en UA) -> eclíptica -> ejes three (Y arriba): (xe, ze, -ye) * AU.
function perifocalToScene(el, xp, yp, out) {
  const { i, node, argPeri } = el;
  const cosW = Math.cos(argPeri), sinW = Math.sin(argPeri);
  const cosN = Math.cos(node), sinN = Math.sin(node);
  const cosI = Math.cos(i), sinI = Math.sin(i);
  // Rotación por ω dentro del plano orbital.
  const xo = xp * cosW - yp * sinW;
  const yo = xp * sinW + yp * cosW;
  const xe = xo * cosN - yo * cosI * sinN;
  const ye = xo * sinN + yo * cosI * cosN;
  const ze = yo * sinI;
  return out.set(xe * AU, ze * AU, -ye * AU);
}

/**
 * Posición en unidades three a partir de la anomalía excéntrica E.
 * el = { a, e, i, node, argPeri } con ángulos en radianes y a en UA.
 */
export function orbitPointAtE(el, E, out) {
  const { a, e } = el;
  return perifocalToScene(el, a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E), out);
}

/** Posición en unidades three a partir de la anomalía media M. `out` tiene set(x, y, z). */
export function orbitalPosition(el, M, out) {
  return orbitPointAtE(el, solveKepler(M, el.e), out);
}
