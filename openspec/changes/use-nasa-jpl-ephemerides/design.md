## Decisiones
- **JSON estático**: sbdb_query.api y horizons.api no envían Access-Control-Allow-Origin, así que la app (GitHub Pages) no puede consultarlas. Un script Node genera public/data/ephemeris.json y public/data/neos.json, que se versionan.
- **Series de elementos**: Horizons entrega elementos osculantes heliocéntricos (eclíptica J2000) cada año de 1950 a 2100; las lunas cada 5 d (Luna) o 30 d (galileanas, Titán) de 2000 a 2050 respecto a su planeta. En ejecución se usa la fila con época más cercana y se propaga con Kepler (M = MA + N·Δt), lo que acota el error de las perturbaciones.
- **Tiempo**: SimClock guarda JD (TDB ≈ UTC a esta escala). Arranca en la fecha actual.
- **NEOs en GPU**: 11 638 instancias; el vertex shader resuelve Kepler. Época relativa a JD_REF para precisión en float32. La selección se hace en CPU bajo demanda (proyección en pantalla).
- **Lunas**: dirección, fase e inclinación reales; distancia multiplicada por un factor visual por sistema (la luna más interna queda a N radios del planeta exagerado).
- **Kepler robusto**: M normalizado y Newton con tolerancia para e≈0.995 (Hale-Bopp).
- **Verificación**: scripts/check-accuracy.mjs compara contra VECTORS de Horizons con umbrales por tipo de cuerpo.
