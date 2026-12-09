## 1. Preparación
- [x] 1.1 Crear .graphifyignore y generar grafo baseline (graphify extract . --code-only)
- [x] 1.2 git mv textures → public/textures; git mv api.js → src/data/asteroids.js (export ASTEROIDS_RAW)
- [x] 1.3 package.json: quitar express/request, añadir @mediapipe/tasks-vision (versión exacta), scripts predev/prebuild
- [x] 1.4 scripts/setup-mediapipe.mjs + .gitignore public/mediapipe; correr npm install y el script
- [x] 1.5 index.html nuevo, src/styles.css, src/config.js

## 2. Núcleo y simulación
- [x] 2.1 astro/kepler.js (solveKepler, orbitalPosition con mapeo Y-arriba)
- [x] 2.2 data/planets.js (PLANETS con argPeri = long_peri − long_node, colores, lunas, nombres ES) y parseAsteroids()
- [x] 2.3 core/SimClock.js
- [x] 2.4 core/SceneManager.js con resize
- [x] 2.5 Verificar: npm run dev muestra escena vacía con starfield, sin errores

## 3. Objetos
- [x] 3.1 objects/Sun.js, objects/Starfield.js
- [x] 3.2 objects/Planet.js (material estándar, luna con pivote, anillo con UV radial)
- [x] 3.3 objects/OrbitLine.js
- [x] 3.4 objects/AsteroidBelt.js (InstancedMesh)
- [x] 3.5 App.js: loop único (clock → planets/asteroids update → camera update → controls.update → render)
- [x] 3.6 Verificar: eclíptica horizontal, órbitas coinciden con trayectorias, draw calls < 30

## 4. Cámara e interacción con ratón
- [x] 4.1 camera/CameraDirector.js (flyTo, following, overview, rotate, zoom)
- [x] 4.2 interaction/Picker.js (pickables explícitos, instanceId)
- [x] 4.3 input/MouseInput.js (click vs arrastre)
- [x] 4.4 ui/InfoPanel.js, ui/Hud.js (Regresar, pausa, velocidad, toasts, teclado)
- [ ] 4.5 Verificar escenarios de camera-navigation

## 5. Control por manos
- [x] 5.1 input/hands/handMath.js
- [x] 5.2 input/hands/HandTracker.js (GPU→CPU fallback, rVFC, stop)
- [x] 5.3 input/hands/HandOverlay.js (miniatura, esqueleto, cursor con progreso)
- [x] 5.4 input/hands/GestureController.js (clasificación, estabilidad, acciones, cooldowns)
- [x] 5.5 Integrar toggle en Hud y leyenda de gestos
- [ ] 5.6 Verificar escenarios de hand-gesture-control con webcam real

## 6. Cierre
- [x] 6.1 Borrar main.js, counter.js, javascript.svg, style.css de la raíz de orrery-app
- [x] 6.2 npm run build && npm run preview bajo /SpaceAppsLinkinSpace/ sin 404
- [x] 6.3 Re-generar grafo y verificar las 5 reglas de dependencia
- [x] 6.4 Actualizar README.md (cómo correr, gestos, permisos de cámara)
- [ ] 6.5 openspec validate --strict y openspec archive
