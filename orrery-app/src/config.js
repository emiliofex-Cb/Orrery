// Constantes globales del Orrery. Ningún otro módulo debe definir números mágicos.
export const AU = 100;                    // unidades three por UA (igual que hoy)
export const SUN_RADIUS = 10;
export const PLANET_RADIUS_SCALE = 0.0001 / 2; // radio = diámetroKm * esto (igual que hoy)
export const ASTEROID_SIZE = { perKm: 0.06, min: 0.08, max: 1.5 };
export const LABELS = { hitPaddingPx: 24, sunColor: '#ffcc55', dotPx: 8, gapPx: 4 };
export const SIM = { defaultDaysPerSecond: 10, min: 0.5, max: 1000 };
export const CAMERA = { overviewPos: [0, 260, 620], minDist: 2, maxDist: 60000, flyMs: 1200, focusRadii: 6 };
export const SKY_RADIUS = 150000;         // esfera de estrellas
export const CAMERA_FAR = 200000;
// Rango de fechas de las efemérides descargadas (JD). Fuera de él la precisión baja.
export const EPHEMERIS_RANGE = { startJd: 2444239.5, endJd: 2480764.5 }; // 1980-01-01 .. 2080-01-01
export const JD_REF = 2461200.5;          // época de referencia para los NEOs (precisión float32 en GPU)
export const MOON_VISUAL = { innerRadii: { earth: 4, jupiter: 3, saturn: 4 }, minRadiusRatio: 0.06 };
export const SMALL_BODY = { minRadius: 0.15 };
export const COMET_TAIL = { maxLen: 40, k: 60, maxR: 5 };
export const NEO_COLORS = { normal: 0x9a8f80, pha: 0xff6b5a };
export const NEO_PICK_PX = 8;             // radio de selección en pantalla de un NEO
export const HANDS = {
  video: { width: 640, height: 480 },
  minScore: 0.6, stableFrames: 4, lostMs: 500,
  emaAlpha: 0.4, deadzone: 0.004,
  rotateGain: Math.PI * 1.5,   // rad por ancho completo de imagen
  zoomGain: 3.0,               // factor = exp(dy * zoomGain)
  pinchEnter: 0.25, pinchExit: 0.35,
  cursorMargin: 0.15,          // zona útil 15%..85% del frame → 0..100% pantalla
  dwellMs: 800, fistHoldMs: 700, repeatMs: 600, cooldownMs: 1200,
  pickEveryNFrames: 3,
};
