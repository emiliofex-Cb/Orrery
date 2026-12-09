## ADDED Requirements

### Requirement: Etiquetas de cuerpos visibles
El sistema SHALL mostrar sobre el Sol y cada planeta una etiqueta con su nombre en español y un punto de color, siempre legible independientemente del tamaño en pantalla del cuerpo.

#### Scenario: Vista general
- **WHEN** la cámara está en la vista general
- **THEN** se ven las 9 etiquetas posicionadas sobre sus cuerpos y siguen su órbita

#### Scenario: Cuerpo detrás de la cámara
- **WHEN** un cuerpo queda detrás de la cámara
- **THEN** su etiqueta se oculta

#### Scenario: Cuerpo enfocado
- **WHEN** la cámara sigue a un planeta
- **THEN** la etiqueta de ese planeta se oculta y las demás siguen visibles

### Requirement: Selección por etiqueta
El sistema SHALL permitir seleccionar un cuerpo apuntando a su etiqueta con el índice durante 800 ms o haciendo click en ella, volando hacia el cuerpo.

#### Scenario: Gesto sobre etiqueta
- **WHEN** el cursor de mano permanece 800 ms dentro del área de la etiqueta de Tierra (con 24 px de margen)
- **THEN** la etiqueta se resalta durante la espera y la cámara vuela a la Tierra mostrando su InfoPanel

#### Scenario: Click sobre etiqueta
- **WHEN** el usuario hace click en la etiqueta de Marte
- **THEN** la cámara vuela a Marte y se muestra su InfoPanel

#### Scenario: Etiquetas superpuestas
- **WHEN** el cursor cae en el área de dos etiquetas
- **THEN** se elige la etiqueta cuyo centro está más cerca del cursor
