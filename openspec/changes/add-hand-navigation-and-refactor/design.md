## Context
Ver proposal.md. Esta es la especificación técnica del refactor y del control por manos.

## Decisiones
- MediaPipe en navegador vs OpenCV-Python: elegido navegador porque GH Pages no admite backend.
- WASM y modelo self-hosted en public/mediapipe para no depender de CDNs en runtime.
- Sin TypeScript ni framework de UI para no ampliar el stack.

## Arquitectura objetivo (`orrery-app/src/`)

| Archivo | Exporta | Responsabilidad |
|---|---|---|
| `main.js` | — | `new App(document.getElementById('app')).start()` |
| `App.js` | `class App` | Construye todo, inyecta dependencias, loop único `tick()` |
| `config.js` | constantes | Todas las constantes numéricas de abajo (nada de números mágicos en otros módulos) |
| `core/SceneManager.js` | `class SceneManager` | `scene`, `camera` (Perspective 60°, near 0.1, far 20000), `renderer` (antialias, `setPixelRatio(min(dpr,2))`, `outputColorSpace = SRGBColorSpace`), `controls` (OrbitControls, `enableDamping`, `dampingFactor 0.08`), `resize()`, `render()` |
| `core/SimClock.js` | `class SimClock` | `days` (tiempo simulado), `daysPerSecond`, `paused`; `update(dtSec)`, `togglePause()`, `faster()` (×2), `slower()` (÷2), clamp `[0.5, 1000]`; dispara `onChange` |
| `astro/kepler.js` | `solveKepler(M, e)`, `orbitalPosition(el, M, out)` | Única implementación de mecánica orbital |
| `data/planets.js` | `PLANETS`, `SUN` | Datos de `main.js:41-72` + colores `main.js:160-169` + lunas, en un solo array de objetos |
| `data/asteroids.js` | `ASTEROIDS_RAW` (contenido de `api.js` movido con `git mv`), `parseAsteroids()` | Convierte filas a `{name, e, a, i, node, peri, M0, n, diameterKm}` numéricos |
| `objects/Sun.js` | `createSun(textures)` | Mesh `MeshBasicMaterial` con textura (se ve "emisivo") + `PointLight(0xffffff, 3, 0, 0)` (decay 0) |
| `objects/Planet.js` | `class Planet` | `group` (posición orbital), `mesh` (`MeshStandardMaterial`, `userData.pick = {kind:'planet', id}`), luna opcional, anillo; `update(days)` |
| `objects/OrbitLine.js` | `createOrbitLine(elements, color)` | 512 puntos con `orbitalPosition` barriendo M de 0 a 2π, `LineLoop`, opacidad 0.5 |
| `objects/AsteroidBelt.js` | `class AsteroidBelt` | Un `InstancedMesh(IcosahedronGeometry(1,0), MeshStandardMaterial{color:0x8a7f72, roughness:1})`, `update(days)`, `getInfo(instanceId)` |
| `objects/Starfield.js` | `createStarfield()` | 4000 `Points` en esfera radio 8000, tamaño 1.5, `sizeAttenuation:false` |
| `camera/CameraDirector.js` | `class CameraDirector` | Única dueña de mover cámara: `flyTo(target)`, `overview()`, `rotate(dAz, dPol)`, `zoom(factor)`, `update(dt)` |
| `interaction/Picker.js` | `class Picker` | `pick(ndcX, ndcY)` → `{kind, id, name, object3D, instanceId?} \| null` |
| `input/MouseInput.js` | `class MouseInput` | `pointerdown`+`pointerup` con desplazamiento < 5 px = click (no confunde arrastre de OrbitControls) → `Picker` → `onSelect` |
| `input/hands/HandTracker.js` | `class HandTracker` | Webcam + `GestureRecognizer`; `start()`, `stop()`, `onResults(cb)` |
| `input/hands/handMath.js` | funciones puras | `palmCenter`, `handSize`, `pinchRatio`, `ema`, `mapToScreen` |
| `input/hands/GestureController.js` | `class GestureController` | Máquina de estados → llama `CameraDirector`, `Picker`, `SimClock`, `Hud` |
| `input/hands/HandOverlay.js` | `class HandOverlay` | Miniatura webcam con esqueleto + cursor + anillo de progreso |
| `ui/InfoPanel.js` | `class InfoPanel` | `show(info)`, `hide()` |
| `ui/Hud.js` | `class Hud` | Botón Regresar, toggle manos, pausa, velocidad, estado de gesto, leyenda, `toast(msg)` |
| `styles.css` | — | Todo el CSS (sin estilos inline en JS salvo transform/posición del cursor) |

**Reglas de dependencia** (se verifican con Graphify al final):
1. Sólo `CameraDirector` escribe `camera.position` / `controls.target`.
2. `input/**` no importa `objects/**` ni `three` salvo `Picker` vía inyección.
3. `astro/kepler.js` y `handMath.js` no importan nada de `three` excepto `Vector3` (kepler) — son puras y testeables.
4. Ningún módulo usa `scene.getObjectByName` ni itera `scene.children`.
5. Un solo `requestAnimationFrame` (en `App`), excepto el loop de inferencia de `HandTracker`.

### Constantes (`config.js`)
```js
export const AU = 100;                    // unidades three por UA (igual que hoy)
export const SUN_RADIUS = 10;
export const PLANET_RADIUS_SCALE = 0.0001 / 2; // radio = diámetroKm * esto (igual que hoy)
export const ASTEROID_SIZE = { perKm: 0.06, min: 0.08, max: 1.5 };
export const SIM = { defaultDaysPerSecond: 10, min: 0.5, max: 1000 };
export const CAMERA = { overviewPos: [0, 260, 620], minDist: 2, maxDist: 4000, flyMs: 1200, focusRadii: 6 };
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
```

### Mecánica orbital (`astro/kepler.js`)
- `solveKepler(M, e)`: Newton, `E0 = e < 0.8 ? M : π`, 6 iteraciones, `E -= (E - e sinE - M)/(1 - e cosE)`.
- `orbitalPosition(el, M, out)` con `el = {a, e, i, node, argPeri}` en radianes:
  `E = solveKepler(M,e)`; `ν = 2·atan2(√(1+e)·sin(E/2), √(1−e)·cos(E/2))`; `r = a(1 − e cosE)`;
  `u = argPeri + ν`; eclíptica: `xe = r(cosΩ cos u − sinΩ sin u cos i)`, `ye = r(sinΩ cos u + cosΩ sin u cos i)`, `ze = r sin u sin i`;
  **mapeo a Three (Y arriba)**: `out.set(xe·AU, ze·AU, −ye·AU)`.
- Planetas: `argPeri = long_peri − long_node`; `M(t) = M0 + 2π·t/period`, `M0 = 0` (sin columna de época; se acepta).
- Asteroides: `argPeri = peri` (col 5), `M0 = M` (col 6), `n` col 7; si `n` es null → `n = 0.9856076686 / a^1.5`; `period = 360/n`; nombre null → `` `Asteroide ${index}` ``; diámetro null → 2 km.

### Planet (`objects/Planet.js`)
- Radio = `diameterKm * PLANET_RADIUS_SCALE` (Tierra ≈ 0.64 u, Júpiter ≈ 7 u).
- Material `MeshStandardMaterial({ map, roughness: 1, metalness: 0 })`; `map.colorSpace = SRGBColorSpace`.
- Rotación propia: `mesh.rotation.y += dt * spin` (spin fijo 0.5 rad/s, decorativo).
- Lunas (`data/planets.js`): Tierra `{ texture:'moon.jpg', radiusRatio:0.27, distanceRadii:4, periodDays:27.32 }`; Júpiter `{ texture:'moon.jpg', radiusRatio:0.08, distanceRadii:3, periodDays:1.77 }`. Luna en un `Object3D` pivote hijo del group; ángulo = `2π·days/periodDays`, plano horizontal.
- Saturno: `RingGeometry(r*1.3, r*2.3, 128)`; remapear UV para que `saturn_ring.png` sea radial (u = (dist−inner)/(outer−inner)); `MeshStandardMaterial({ map, transparent:true, side:DoubleSide, alphaTest:0.05 })`; `rotation.x = −π/2 + 26.7°` (inclinación axial, no orbital como hoy).
- `getInfo()` → `{ name, nombreEs, a, e, i, periodDays, diameterKm }` para el InfoPanel (nombres en español: Mercurio, Venus, Tierra, Marte, Júpiter, Saturno, Urano, Neptuno).

### AsteroidBelt
- `count = 3332`; matriz por instancia con `Object3D` dummy reutilizado; escala = `clamp(diameterKm*0.06, 0.08, 1.5)`.
- `update(days)`: para cada i, `M = M0 + n·days` (rad), `orbitalPosition` → `setMatrixAt`; `instanceMatrix.needsUpdate = true`; `computeBoundingSphere()` sólo una vez al crear con radio 5·AU para que el raycast no falle.
- `userData.pick = { kind:'asteroid' }`; `getInfo(id)` → `{ name, a, e, i, periodDays, diameterKm }`.

### CameraDirector
- Estado: `mode ∈ {'free','flying','following'}`, `focus` (objeto con `getWorldPosition` y `radius`).
- `flyTo(focus)`: guarda pos/target inicial; destino = posición actual del foco + offset con dirección `(0, 0.35, 1).normalize() * focus.radius * focusRadii`; easing `easeInOutCubic` en `flyMs`; en cada `update` recalcula el destino (el foco se mueve). Al terminar → `following`.
- `following`: cada frame `delta = focusPos − lastFocusPos`; `camera.position.add(delta)`; `controls.target.copy(focusPos)`. Así el usuario puede seguir orbitando/zoom con ratón o manos mientras sigue al planeta (hoy el lerp del follow lo impide).
- `overview()`: vuela a `overviewPos` con target `(0,0,0)`, `focus = null`, al terminar → `free`.
- `rotate(dAz, dPol)`: `Spherical.setFromVector3(camera.position − target)`, `theta += dAz`, `phi = clamp(phi + dPol, 0.05, π−0.05)`, reconstruir. Ignorado mientras `flying`.
- `zoom(factor)`: `radius = clamp(radius·factor, max(minDist, focus?.radius*1.5), maxDist)`.
- `update(dt)` se llama antes de `controls.update()`.

### Picker
- Lista explícita de pickables: meshes de Sol, planetas, lunas (apuntan a su planeta) y el `InstancedMesh`. `Raycaster.setFromCamera(ndc)`; `intersectObjects(pickables, false)`; primer hit → leer `object.userData.pick` (+ `instanceId` si asteroide).
- Sol: `kind:'sun'`, `flyTo` con radius 10.

---


## Control por manos

### HandTracker
- `npm i @mediapipe/tasks-vision@<versión exacta actual>` (fijar sin `^`).
- Script `orrery-app/scripts/setup-mediapipe.mjs` (enganchado en `predev` y `prebuild`): copia `node_modules/@mediapipe/tasks-vision/wasm/*` → `public/mediapipe/wasm/` y, si no existe, descarga `https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/latest/gesture_recognizer.task` → `public/mediapipe/gesture_recognizer.task`. Añadir `public/mediapipe/` a `orrery-app/.gitignore`. Todo se sirve desde el propio sitio (sin CDN en runtime).
- Init:
  ```js
  const base = import.meta.env.BASE_URL;
  const fileset = await FilesetResolver.forVisionTasks(`${base}mediapipe/wasm`);
  this.recognizer = await GestureRecognizer.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: `${base}mediapipe/gesture_recognizer.task`, delegate: 'GPU' },
    runningMode: 'VIDEO', numHands: 2,
    minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.6, minTrackingConfidence: 0.5,
  });
  ```
  Si falla con GPU → reintentar con `delegate: 'CPU'`.
- `getUserMedia({ video: { width:640, height:480, facingMode:'user' }, audio:false })`; errores `NotAllowedError`/`NotFoundError` → `Hud.toast('No se pudo acceder a la cámara')` y el toggle vuelve a off.
- Loop: `video.requestVideoFrameCallback` si existe, si no RAF; sólo inferir si `video.currentTime !== lastTime`; `recognizeForVideo(video, performance.now())`.
- Emite `{ hands: [{ landmarks, gesture, score, handedness }], timestamp }` donde `gesture = result.gestures[k][0].categoryName` (`None|Closed_Fist|Open_Palm|Pointing_Up|Thumb_Down|Thumb_Up|Victory|ILoveYou`).
- `stop()`: cancelar loop, `track.stop()` de todas las pistas, `recognizer.close()`.

### handMath (puro)
- Coordenadas espejadas: `x' = 1 − x` (para que mover la mano a la derecha mueva a la derecha).
- `palmCenter(lm)` = promedio de landmarks 0, 5, 9, 13, 17.
- `handSize(lm)` = distancia 0→9.
- `pinchRatio(lm)` = dist(4, 8) / handSize.
- `mapToScreen(x, y, margin)` = `clamp((x − m)/(1 − 2m), 0, 1)` por eje.

### GestureController — clasificación por mano (en orden de prioridad)
1. `PINCH` si `pinchRatio < pinchEnter` (o `< pinchExit` si ya estaba en PINCH → histéresis).
2. Si `score ≥ minScore`: `Open_Palm→PALM`, `Pointing_Up→POINT`, `Closed_Fist→FIST`, `Victory→VICTORY`, `Thumb_Up→THUMB_UP`, `Thumb_Down→THUMB_DOWN`.
3. Si no → `NONE`.
Una pose sólo se **activa** tras `stableFrames` frames consecutivos iguales; cambiar de pose resetea anclas y temporizadores. Sin manos durante `lostMs` → `IDLE` (cursor oculto).

### Acciones
| Pose activa | Acción | Detalle |
|---|---|---|
| PALM (1 mano) | Rotar | `d = ema(palmCenter) − prev`; si `|d| > deadzone`: `rotate(−d.x·rotateGain, −d.y·rotateGain·0.6)` |
| PINCH (1 mano) | Zoom | punto = medio(4, 8); `zoom(exp(d.y·zoomGain))` → subir la mano acerca |
| 2 manos en PALM o PINCH | Zoom bimanual (prioridad sobre 1 mano) | `zoom(prevDist / curDist)` entre palmCenters → separar acerca |
| POINT | Cursor + selección por permanencia | cursor = `mapToScreen(landmark 8)`; cada `pickEveryNFrames` → `Picker.pick`; mismo objetivo `dwellMs` → `onSelect` (flyTo + InfoPanel) y `cooldownMs` |
| FIST | Regresar | sostenido `fistHoldMs` → `overview()` + `InfoPanel.hide()`; cooldown |
| VICTORY | Pausa | al activarse `SimClock.togglePause()`; cooldown |
| THUMB_UP / THUMB_DOWN | Velocidad | al activarse y cada `repeatMs` mientras se mantenga: `faster()` / `slower()` |
Cada frame `Hud.setGesture(label)` con etiqueta en español ("Rotar", "Zoom", "Apuntar", "Regresar…", "Pausa", "Más rápido", "Más lento").

### HandOverlay
- Panel inferior-izquierdo 240×180: `<video>` con `transform: scaleX(-1)` + `<canvas>` encima (también espejado) dibujado con `DrawingUtils` (`drawConnectors(lm, GestureRecognizer.HAND_CONNECTIONS)`, `drawLandmarks`).
- Cursor: `div.hand-cursor` 28 px `position:fixed`, movido con `transform: translate()`; progreso de dwell/fist como `conic-gradient` vía variable CSS `--p` (0..1).

### UI (`index.html` + `Hud` + `InfoPanel`)
- `index.html`: `<div id="app"></div>` + `<script type="module" src="/src/main.js">`; título "Orrery — Sistema Solar"; sin estilos inline; se elimina `#planet-info`.
- Hud: arriba-izquierda botón "← Regresar" (visible sólo si hay foco); abajo-derecha: botón "✋ Control por manos" (toggle, `aria-pressed`), botón pausa ⏯, texto `×N días/s`, etiqueta del gesto actual, botón "?" que despliega la leyenda de gestos; toasts arriba-centro 3 s.
- InfoPanel arriba-derecha con nombre, a (UA), e, i (°), período (días/años), diámetro (km).
- Teclado opcional: `Espacio` pausa, `+`/`-` velocidad, `Esc` regresar.

### Limpieza
- `git mv orrery-app/textures orrery-app/public/textures`; rutas `${import.meta.env.BASE_URL}textures/<file>`.
- `git mv orrery-app/api.js orrery-app/src/data/asteroids.js` (renombrar export a `ASTEROIDS_RAW`).
- Borrar `counter.js`, `javascript.svg`, `style.css`, `main.js` raíz (reemplazados por `src/`).
- `package.json`: quitar `express` y `request`; añadir `@mediapipe/tasks-vision`; scripts `predev`/`prebuild` → `node scripts/setup-mediapipe.mjs`.
- No tocar `dist/`, `textures/`, `package.json` de la raíz del repo.

---

