## ADDED Requirements

### Requirement: Datos generados desde APIs de JPL
El sistema SHALL obtener los elementos orbitales de JPL Horizons y JPL SBDB mediante un script Node y SHALL servirlos como JSON estático, sin depender de la red en tiempo de build ni de ejecución.

#### Scenario: Generación de datos
- **WHEN** se ejecuta npm run data:nasa
- **THEN** se escriben public/data/ephemeris.json con todos los cuerpos del catálogo y public/data/neos.json con los NEOs de H<22, cada uno con su época

#### Scenario: Cuerpo no encontrado
- **WHEN** Horizons responde "No matches found" o sin bloque de efemérides para un cuerpo
- **THEN** el script termina con código distinto de cero indicando el cuerpo y el mensaje de Horizons

#### Scenario: Build sin red
- **WHEN** se ejecuta npm run build sin conexión
- **THEN** el build termina correctamente usando los JSON versionados
