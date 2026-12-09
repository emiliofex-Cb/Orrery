# Orrery

Simulación 3D del Sistema Solar (Vite + three.js) con navegación por ratón y por gestos de mano (webcam, MediaPipe en el navegador).

## Cómo correr
```bash
cd orrery-app
npm install
npm run dev      # servidor de desarrollo en /Orrery/
npm run build    # build de producción en orrery-app/dist
npm run preview  # sirve el build
```
`predev`/`prebuild` ejecutan `scripts/setup-mediapipe.mjs`, que copia los WASM de MediaPipe a `public/mediapipe/wasm` y descarga el modelo `gesture_recognizer.task` (requiere internet la primera vez). Todo se sirve desde el propio sitio.

## Deploy
Cada push a `main` publica la app en GitHub Pages con GitHub Actions ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). También se puede lanzar a mano desde la pestaña **Actions**. En el repo, **Settings → Pages → Source** debe estar en **GitHub Actions**.

## Datos de NASA/JPL
Las posiciones son reales: el tiempo simulado es una fecha juliana que arranca en la fecha actual (botón **Hoy** para volver).
- **Planetas, Luna, galileanas, Titán, planetas enanos y cometas**: elementos osculantes de [JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html), cada cuerpo con una serie en el tiempo (1980–2080; lunas 2016–2040).
- **Asteroides**: NEOs con H < 22 (~11 600) de la [SBDB Query API](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html), con su propia época. Los potencialmente peligrosos se ven en rojo.
- Las APIs de JPL no admiten CORS, así que los datos se descargan con un script y se versionan en `orrery-app/public/data/`:
  ```bash
  npm run data:nasa    # regenera ephemeris.json y neos.json (necesita internet)
  npm run data:check   # compara el orrery con vectores de Horizons; falla si supera los umbrales
  ```
- Limitaciones: las lunas tienen distancia exagerada (fase y dirección reales); fuera de 1980–2080 la precisión baja; los NEOs con época antigua (~3 %, p. ej. Bennu) y los que tengan acercamientos a la Tierra (p. ej. Apophis tras 2029) se desvían de la realidad.

## Ratón y teclado
- Arrastrar: rotar. Rueda: zoom. Click (sin arrastrar) sobre un cuerpo: vuela hacia él, lo sigue y muestra su información.
- `Esc` o botón "← Regresar": vista general. `Espacio`: pausa. `+` / `-`: velocidad.

## Control por manos
Pulsa "✋ Control por manos" y acepta el permiso de cámara (solo se pide al activarlo; al desactivarlo la cámara se apaga).

| Gesto | Acción |
|---|---|
| Palma abierta moviéndose | Rotar la vista |
| Pinza (pulgar + índice) subiendo/bajando | Acercar / alejar |
| Dos manos (palma o pinza) separándose/juntándose | Acercar / alejar |
| Índice arriba sobre un cuerpo ~0.8 s | Seleccionar |
| Puño sostenido ~0.7 s | Regresar a la vista general |
| Victoria (V) | Pausa / reanudar |
| Pulgar arriba / abajo | Más rápido / más lento |

Requiere HTTPS o `localhost` para acceder a la cámara.

## Desarrollo guiado por especificaciones
Las especificaciones están en `openspec/` (OpenSpec) y el grafo del código se genera con Graphify (`graphify update .`, salida en `graphify-out/`).

## Créditos
Este proyecto nació como **SpaceAppsLinkinSpace**, nuestro proyecto para el [NASA Space Apps Challenge 2024](https://www.spaceappschallenge.org/), hecho junto con [@aaariasss](https://github.com/aaariasss), [@Xobi22](https://github.com/Xobi22) y [@192345](https://github.com/192345). Repositorio original: [EmilioFex20/SpaceAppsLinkinSpace](https://github.com/EmilioFex20/SpaceAppsLinkinSpace).
