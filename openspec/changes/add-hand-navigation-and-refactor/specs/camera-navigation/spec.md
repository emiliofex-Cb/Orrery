## ADDED Requirements

### Requirement: Selección y seguimiento de cuerpos
El sistema SHALL volar suavemente hacia el cuerpo seleccionado, seguirlo mientras orbita y mostrar su información, permitiendo seguir rotando y haciendo zoom durante el seguimiento.

#### Scenario: Click en planeta
- **WHEN** el usuario hace click (sin arrastrar) sobre un planeta
- **THEN** la cámara vuela hacia él en ~1.2 s, lo sigue y el InfoPanel muestra sus datos

#### Scenario: Arrastre no selecciona
- **WHEN** el usuario arrastra más de 5 px
- **THEN** la cámara rota y no se selecciona ningún cuerpo

#### Scenario: Click en asteroide
- **WHEN** el usuario hace click sobre un asteroide
- **THEN** el InfoPanel muestra el nombre y elementos de ese asteroide

### Requirement: Regreso a vista general
El sistema SHALL volver a la vista general con botón Regresar, tecla Esc o gesto de puño.

#### Scenario: Botón Regresar
- **WHEN** hay un cuerpo enfocado y el usuario pulsa Regresar
- **THEN** la cámara vuela a la vista general, el InfoPanel se oculta y el botón desaparece
