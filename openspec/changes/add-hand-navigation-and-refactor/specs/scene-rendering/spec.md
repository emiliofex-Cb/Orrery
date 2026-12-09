## ADDED Requirements

### Requirement: Render eficiente de asteroides
El sistema SHALL renderizar todos los asteroides con un único InstancedMesh.

#### Scenario: Draw calls acotados
- **WHEN** la escena completa está visible
- **THEN** renderer.info.render.calls es menor que 30

### Requirement: Escena iluminada y adaptable
El sistema SHALL iluminar planetas desde el Sol, mostrar los anillos de Saturno con textura y adaptarse al tamaño de ventana.

#### Scenario: Redimensionar ventana
- **WHEN** la ventana cambia de tamaño
- **THEN** el canvas y el aspect de la cámara se actualizan sin deformación

#### Scenario: Build en GitHub Pages
- **WHEN** se sirve el build bajo /SpaceAppsLinkinSpace/
- **THEN** texturas, wasm y modelo de MediaPipe cargan sin 404
