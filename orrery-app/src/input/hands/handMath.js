// Funciones puras para landmarks de MediaPipe (coordenadas normalizadas 0..1).
// Todas las posiciones devueltas están espejadas (x' = 1 − x) para que
// mover la mano a la derecha mueva el cursor a la derecha.

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Promedio de las bases de los dedos y la muñeca (landmarks 0, 5, 9, 13, 17). */
export function palmCenter(lm) {
  const ids = [0, 5, 9, 13, 17];
  let x = 0, y = 0;
  for (const id of ids) { x += lm[id].x; y += lm[id].y; }
  return { x: 1 - x / ids.length, y: y / ids.length };
}

/** Tamaño de la mano: distancia muñeca (0) → base del dedo medio (9). */
export function handSize(lm) {
  return Math.hypot(lm[0].x - lm[9].x, lm[0].y - lm[9].y);
}

/** Distancia pulgar–índice (4–8) normalizada por el tamaño de la mano. */
export function pinchRatio(lm) {
  const d = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);
  return d / (handSize(lm) || 1e-6);
}

/** Media móvil exponencial; sirve para números o puntos {x, y}. */
export function ema(prev, cur, alpha) {
  if (prev === null || prev === undefined) return cur;
  if (typeof cur === 'number') return prev + alpha * (cur - prev);
  return { x: prev.x + alpha * (cur.x - prev.x), y: prev.y + alpha * (cur.y - prev.y) };
}

/** Mapea la zona útil [m, 1−m] del frame a [0, 1] por eje. */
export function mapToScreen(x, y, margin) {
  const span = 1 - 2 * margin;
  return { x: clamp01((x - margin) / span), y: clamp01((y - margin) / span) };
}
