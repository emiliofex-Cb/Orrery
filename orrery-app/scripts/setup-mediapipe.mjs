// Copia los WASM de MediaPipe a public/ y descarga el modelo si no existe.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origenWasm = join(raiz, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const destino = join(raiz, 'public', 'mediapipe');
const destinoWasm = join(destino, 'wasm');
const modelo = join(destino, 'gesture_recognizer.task');
const URL_MODELO =
  'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/latest/gesture_recognizer.task';

if (!existsSync(origenWasm)) {
  console.error('[mediapipe] Falta node_modules/@mediapipe/tasks-vision. Ejecuta npm install.');
  process.exit(1);
}
mkdirSync(destinoWasm, { recursive: true });
cpSync(origenWasm, destinoWasm, { recursive: true });
console.log('[mediapipe] WASM copiado a public/mediapipe/wasm');

if (!existsSync(modelo)) {
  console.log('[mediapipe] Descargando modelo...');
  const res = await fetch(URL_MODELO);
  if (!res.ok) {
    console.error(`[mediapipe] No se pudo descargar el modelo: HTTP ${res.status}`);
    process.exit(1);
  }
  writeFileSync(modelo, Buffer.from(await res.arrayBuffer()));
  console.log('[mediapipe] Modelo guardado en public/mediapipe/gesture_recognizer.task');
}
