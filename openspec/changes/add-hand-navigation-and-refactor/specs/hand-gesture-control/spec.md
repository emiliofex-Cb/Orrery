## ADDED Requirements

### Requirement: Activación del control por manos
El sistema SHALL activar el seguimiento de manos solo a petición del usuario y SHALL liberar la cámara al desactivarlo.

#### Scenario: Permiso concedido
- **WHEN** el usuario activa "Control por manos" y concede la cámara
- **THEN** aparece la miniatura con el esqueleto de la mano y la etiqueta de gesto

#### Scenario: Permiso denegado
- **WHEN** el usuario niega el permiso de cámara
- **THEN** se muestra un aviso y el control vuelve a desactivado

#### Scenario: Desactivar
- **WHEN** el usuario desactiva el control
- **THEN** todas las pistas de video se detienen

### Requirement: Navegación continua por gestos
El sistema SHALL rotar con la palma abierta en movimiento y SHALL hacer zoom con pinza vertical o con dos manos, aplicando suavizado y zona muerta.

#### Scenario: Rotar con palma
- **WHEN** una palma abierta se mueve horizontalmente durante al menos 4 frames
- **THEN** la cámara rota en azimut en la misma dirección aparente

#### Scenario: Zoom con pinza
- **WHEN** el usuario hace pinza y sube la mano
- **THEN** la cámara se acerca al objetivo

#### Scenario: Mano quieta
- **WHEN** la palma se mueve menos que la zona muerta
- **THEN** la cámara no se mueve

### Requirement: Acciones discretas por gestos
El sistema SHALL seleccionar por permanencia del dedo índice, regresar con puño sostenido, pausar con victoria y cambiar velocidad con pulgar arriba/abajo, con cooldown.

#### Scenario: Selección por permanencia
- **WHEN** el cursor del índice permanece 800 ms sobre un planeta
- **THEN** la cámara vuela a ese planeta y el InfoPanel se muestra

#### Scenario: Puño sostenido
- **WHEN** el usuario mantiene el puño 700 ms
- **THEN** la cámara vuelve a la vista general

#### Scenario: Victoria
- **WHEN** se detecta el gesto de victoria
- **THEN** la simulación alterna pausa una sola vez hasta pasar el cooldown

#### Scenario: Sin manos
- **WHEN** no se detecta ninguna mano durante 500 ms
- **THEN** el cursor se oculta y no se ejecuta ninguna acción
