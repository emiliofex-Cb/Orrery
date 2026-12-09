## ADDED Requirements

### Requirement: Propagación kepleriana única
El sistema SHALL calcular posiciones de planetas y asteroides con una sola función orbitalPosition basada en la ecuación de Kepler, con la eclíptica en el plano horizontal (Y arriba).

#### Scenario: Velocidad variable en la órbita
- **WHEN** la simulación corre y Mercurio pasa por su perihelio
- **THEN** su velocidad angular aparente es mayor que en su afelio

#### Scenario: Datos de asteroides incompletos
- **WHEN** una fila de asteroide tiene name, n o diameter en null
- **THEN** se usa "Asteroide <índice>", n = 0.9856076686 / a^1.5 y 2 km respectivamente, sin errores

### Requirement: Tiempo simulado controlable
El sistema SHALL avanzar un tiempo simulado en días con velocidad ajustable entre 0.5 y 1000 días/s y SHALL permitir pausar.

#### Scenario: Pausa
- **WHEN** el usuario pausa
- **THEN** ningún cuerpo cambia de posición hasta reanudar

#### Scenario: Límites de velocidad
- **WHEN** el usuario acelera estando en 1000 días/s
- **THEN** la velocidad permanece en 1000 días/s
