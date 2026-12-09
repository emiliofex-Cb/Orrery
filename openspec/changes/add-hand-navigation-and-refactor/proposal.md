## Why
El orrery solo se controla con ratón y su código vive en un único main.js con lógica duplicada, 3 332 meshes de asteroides y bugs de cámara/escala. Queremos navegación sin contacto con las manos (webcam) y una base de código modular y rápida.

## What Changes
- Refactor de orrery-app a módulos ES bajo src/ (core, astro, data, objects, camera, interaction, input, ui).
- Propagación kepleriana única con tiempo simulado controlable (pausa/velocidad).
- Asteroides en un InstancedMesh; materiales iluminados; anillos de Saturno texturizados; starfield; resize.
- CameraDirector único con vuelo suave, seguimiento y vista general.
- Control por gestos con MediaPipe GestureRecognizer en el navegador: rotar, zoom, apuntar y seleccionar, regresar, pausa y velocidad.
- **BREAKING**: se eliminan main.js, api.js, counter.js, style.css de la raíz de orrery-app; texturas pasan a public/.

## Impact
- Código: orrery-app/** completo. Dependencias: +@mediapipe/tasks-vision, −express, −request.
- Requiere permiso de cámara solo al activar el control por manos.
