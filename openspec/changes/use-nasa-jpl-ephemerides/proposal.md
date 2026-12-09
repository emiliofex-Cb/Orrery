## Why
Las posiciones del orrery no corresponden a ninguna fecha real: los planetas arrancan en su perihelio, los asteroides no tienen época y las lunas tienen períodos inventados. Queremos exactitud verificable usando los datos de NASA/JPL.

## What Changes
- Script Node que descarga elementos osculantes de JPL Horizons (planetas, lunas, planetas enanos, cometas) y NEOs con H<22 de JPL SBDB, y genera JSON estático en public/data/ (las APIs de JPL no permiten CORS).
- El tiempo simulado pasa a ser una fecha juliana real que arranca hoy; HUD con fecha, botón Hoy y aviso fuera de rango.
- Cada cuerpo nombrado usa la fila de elementos con la época más cercana; NEOs con su propia época.
- Lunas reales (Luna, galileanas, Titán) con escala visual; planetas enanos y cometas con órbita, etiqueta y cola.
- NEOs propagados en GPU, PHAs resaltados, diámetro estimado por H cuando falta.
- Script de verificación que compara contra vectores de Horizons.
- **BREAKING**: se eliminan src/data/planets.js y src/data/asteroids.js.

## Impact
- Nuevos: scripts/fetch-nasa-data.mjs, scripts/check-accuracy.mjs, src/data/catalog.js, src/data/loadData.js, src/astro/ephemeris.js, src/objects/Moon.js, src/objects/SmallBody.js, public/data/*.json.
- Editados: kepler.js, SimClock, Planet, OrbitLine, AsteroidBelt, Starfield, SceneManager, Picker, App, main, BodyLabels, Hud, InfoPanel, config, styles.
