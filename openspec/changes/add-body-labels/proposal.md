## Why
Los planetas se dibujan a escala relativa real y desde la vista general ocupan menos de un píxel, así que no se pueden apuntar con el cursor de mano ni con el ratón. Hace falta un objetivo visible y fácil de apuntar para cada cuerpo.

## What Changes
- Etiquetas DOM (punto de color + nombre en español) proyectadas sobre el Sol y cada planeta, actualizadas cada frame.
- El Picker prueba primero un hit-test en pantalla contra las etiquetas (con margen) y luego el raycast.
- La etiqueta apuntada con la mano se resalta mientras corre la permanencia; al completarla se vuela al cuerpo.
- Click en una etiqueta selecciona el cuerpo; la etiqueta del cuerpo enfocado se oculta.

## Impact
- Nuevo: orrery-app/src/ui/BodyLabels.js.
- Editados: interaction/Picker.js, input/hands/GestureController.js, App.js, config.js, styles.css, ui/Hud.js.
- input/** sigue sin importar ui/, objects/ ni three (las etiquetas se inyectan).
