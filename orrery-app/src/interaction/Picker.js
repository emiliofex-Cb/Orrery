import * as THREE from 'three';

// Selección con prioridad: etiquetas en pantalla → raycast contra mallas → objetos puntuales en pantalla.
// Cada malla pickable lleva userData.pick = { kind, id, name? }.
//   screenTargets (opcional): { hitTest(px, py) } — etiquetas, más fáciles de apuntar que cuerpos sub-píxel.
//   pointTargets  (opcional): { pickScreen(px, py, camera, width, height) } — p. ej. los NEOs.
export class Picker {
  constructor(camera, pickables, screenTargets = null, pointTargets = null) {
    this.camera = camera;
    this.pickables = pickables;
    this.screenTargets = screenTargets;
    this.pointTargets = pointTargets;
    this.raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
  }

  /** ndcX/ndcY en [-1, 1]. Devuelve { kind, id, name, ... } o null. */
  pick(ndcX, ndcY) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const px = ((ndcX + 1) / 2) * width;
    const py = ((1 - ndcY) / 2) * height;

    if (this.screenTargets) {
      const target = this.screenTargets.hitTest(px, py);
      if (target) return target;
    }

    this._ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    const info = hits.length > 0 ? hits[0].object.userData.pick : null;
    if (info) return { kind: info.kind, id: info.id, name: info.name, object3D: hits[0].object };

    return this.pointTargets ? this.pointTargets.pickScreen(px, py, this.camera, width, height) : null;
  }
}
