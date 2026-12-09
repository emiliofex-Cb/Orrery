## ADDED Requirements

### Requirement: Tiempo simulado como fecha real
El sistema SHALL representar el tiempo simulado como fecha juliana, iniciando en la fecha actual, y SHALL mostrar la fecha en el HUD.

#### Scenario: Inicio
- **WHEN** se abre la aplicación
- **THEN** el HUD muestra la fecha de hoy y los cuerpos están en su posición de hoy

#### Scenario: Volver a hoy
- **WHEN** el usuario pulsa "Hoy" tras avanzar el tiempo
- **THEN** la fecha simulada vuelve a la actual

#### Scenario: Fuera de rango
- **WHEN** la fecha simulada sale del rango 1950–2100
- **THEN** el HUD muestra un aviso de precisión reducida

### Requirement: Posiciones coinciden con Horizons
El sistema SHALL calcular posiciones que coincidan con los vectores de JPL Horizons dentro de umbrales por tipo de cuerpo.

#### Scenario: Verificación automática
- **WHEN** se ejecuta npm run data:check
- **THEN** el error angular es menor que 0.05° en planetas y enanos, 0.5° en cometas, 3° en lunas y 1° en NEOs, y el script termina con código cero
