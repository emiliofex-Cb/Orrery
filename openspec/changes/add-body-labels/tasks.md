## 1. Etiquetas
- [x] 1.1 config.js: constante LABELS (hitPaddingPx, sunColor)
- [x] 1.2 ui/BodyLabels.js: crear etiquetas, update() con proyección, measure(), setFocused(), setHover(), hitTest()
- [x] 1.3 styles.css: estilos .body-labels, .body-label, punto, hover

## 2. Selección
- [x] 2.1 interaction/Picker.js: screenTargets opcional consultado antes del raycast
- [x] 2.2 input/hands/GestureController.js: dependencia labels, setHover en _point, limpiar en reset/_resetSingleTimers
- [x] 2.3 App.js: crear BodyLabels, inyectar en Picker y GestureController, setFocused en select/goOverview, update en _tick, measure en resize
- [x] 2.4 ui/Hud.js: actualizar leyenda del gesto de índice

## 3. Verificación
- [x] 3.1 npm run build sin errores
- [x] 3.2 Captura headless: 9 etiquetas visibles en la vista general, sin errores de consola
- [ ] 3.3 Prueba manual con webcam: apuntar a etiqueta → resalta → vuela (usuario)
