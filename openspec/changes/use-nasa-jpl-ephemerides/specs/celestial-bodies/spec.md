## ADDED Requirements

### Requirement: Lunas reales con escala visual
El sistema SHALL mostrar la Luna, Ío, Europa, Ganímedes, Calisto y Titán con su posición angular real respecto a su planeta y una distancia exagerada para que sean visibles.

#### Scenario: Lunas al enfocar un planeta
- **WHEN** la cámara sigue a Júpiter
- **THEN** se ven las cuatro lunas galileanas con sus etiquetas en el orden real de distancias

#### Scenario: Etiquetas de lunas ocultas en la vista general
- **WHEN** no hay ningún planeta enfocado
- **THEN** las etiquetas de las lunas no se muestran

### Requirement: Planetas enanos y cometas
El sistema SHALL mostrar Plutón, Ceres, Eris, Haumea, Makemake y los cometas del catálogo con su órbita y etiqueta seleccionable.

#### Scenario: Cola de cometa
- **WHEN** un cometa está a menos de 5 UA del Sol
- **THEN** muestra una cola orientada en sentido opuesto al Sol

### Requirement: NEOs de SBDB
El sistema SHALL mostrar los NEOs con H<22 de SBDB, resaltar los potencialmente peligrosos y estimar el diámetro por H cuando falte.

#### Scenario: Información de un NEO
- **WHEN** el usuario selecciona un NEO sin diámetro medido
- **THEN** el InfoPanel muestra un diámetro marcado como estimado, su H, si es PHA y la fecha de sus elementos

### Requirement: Capas conmutables
El sistema SHALL permitir ocultar y mostrar asteroides, planetas enanos, cometas y órbitas.

#### Scenario: Ocultar cometas
- **WHEN** el usuario desactiva la capa Cometas
- **THEN** desaparecen los cometas, sus órbitas, colas y etiquetas
