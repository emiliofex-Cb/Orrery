## 1. Datos
- [x] 1.1 src/data/catalog.js con planetas, lunas, enanos, cometas y series
- [x] 1.2 scripts/fetch-nasa-data.mjs + npm run data:nasa; generar public/data/*.json

## 2. Mecánica orbital
- [x] 2.1 kepler.js: solver robusto y orbitPointAtE
- [x] 2.2 astro/ephemeris.js: jd/fecha y ElementSeries
- [x] 2.3 scripts/check-accuracy.mjs + npm run data:check pasando umbrales

## 3. Tiempo real
- [x] 3.1 SimClock en JD con today()
- [x] 3.2 HUD: fecha, botón Hoy, aviso fuera de rango, fuente de datos

## 4. Cuerpos
- [x] 4.1 Planet con ElementSeries; OrbitLine por anomalía excéntrica
- [x] 4.2 Moon.js con escala visual por sistema
- [x] 4.3 SmallBody.js (enanos y cometas con cola)
- [x] 4.4 AsteroidBelt en GPU con pickScreen; eliminar planets.js y asteroids.js

## 5. App y UI
- [x] 5.1 loadData.js y main.js con pantalla de carga
- [x] 5.2 App con mapa de cuerpos, selección genérica y distancias en vivo
- [x] 5.3 Picker con objetivos de pantalla ordenados
- [x] 5.4 BodyLabels con padres y categorías; capas en HUD; InfoPanel ampliado

## 6. Verificación
- [x] 6.1 npm run build y preview sin 404 de data/*.json
- [x] 6.2 Captura headless sin errores de consola
- [x] 6.3 graphify update y reglas de dependencia
- [ ] 6.4 Prueba manual del usuario (fecha, lunas, capas, gestos)
