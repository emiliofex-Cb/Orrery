import * as THREE from 'three';
import { CAMERA } from '../config.js';

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const VIEW_DIR = new THREE.Vector3(0, 0.35, 1).normalize();

// Única dueña de mover la cámara: vuelo suave, seguimiento, vista general, rotación y zoom.
// Un "foco" es cualquier objeto con { radius, getWorldPosition(out) }.
export class CameraDirector {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;
    this.mode = 'free'; // 'free' | 'flying' | 'following'
    this.focus = null;

    this._elapsed = 0;
    this._startPos = new THREE.Vector3();
    this._startTarget = new THREE.Vector3();
    this._destPos = new THREE.Vector3();
    this._destTarget = new THREE.Vector3();
    this._focusPos = new THREE.Vector3();
    this._lastFocusPos = new THREE.Vector3();
    this._offset = new THREE.Vector3();
    this._spherical = new THREE.Spherical();

    // Posición inicial: vista general.
    this.camera.position.set(...CAMERA.overviewPos);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  flyTo(focus) {
    this.focus = focus;
    this._beginFlight();
    this.controls.minDistance = Math.max(CAMERA.minDist, focus.radius * 1.5);
  }

  overview() {
    this.focus = null;
    this._beginFlight();
    this.controls.minDistance = CAMERA.minDist;
  }

  _beginFlight() {
    this.mode = 'flying';
    this._elapsed = 0;
    this._startPos.copy(this.camera.position);
    this._startTarget.copy(this.controls.target);
  }

  rotate(dAz, dPol) {
    if (this.mode === 'flying') return;
    this._offset.copy(this.camera.position).sub(this.controls.target);
    this._spherical.setFromVector3(this._offset);
    this._spherical.theta += dAz;
    this._spherical.phi = THREE.MathUtils.clamp(this._spherical.phi + dPol, 0.05, Math.PI - 0.05);
    this._offset.setFromSpherical(this._spherical);
    this.camera.position.copy(this.controls.target).add(this._offset);
  }

  zoom(factor) {
    if (this.mode === 'flying') return;
    this._offset.copy(this.camera.position).sub(this.controls.target);
    const min = Math.max(CAMERA.minDist, this.focus ? this.focus.radius * 1.5 : 0);
    const len = THREE.MathUtils.clamp(this._offset.length() * factor, min, CAMERA.maxDist);
    this._offset.setLength(len);
    this.camera.position.copy(this.controls.target).add(this._offset);
  }

  /** Se llama una vez por frame, antes de controls.update(). */
  update(dt) {
    if (this.mode === 'flying') {
      this._elapsed += dt * 1000;
      const k = Math.min(this._elapsed / CAMERA.flyMs, 1);
      const e = easeInOutCubic(k);

      if (this.focus) {
        // El foco se mueve: se recalcula el destino en cada frame.
        this.focus.getWorldPosition(this._focusPos);
        const dist = Math.max(this.focus.radius * CAMERA.focusRadii, CAMERA.minDist * 1.5);
        this._destTarget.copy(this._focusPos);
        this._destPos.copy(VIEW_DIR).multiplyScalar(dist).add(this._focusPos);
      } else {
        this._destTarget.set(0, 0, 0);
        this._destPos.set(...CAMERA.overviewPos);
      }

      this.camera.position.lerpVectors(this._startPos, this._destPos, e);
      this.controls.target.lerpVectors(this._startTarget, this._destTarget, e);

      if (k >= 1) {
        if (this.focus) {
          this.mode = 'following';
          this._lastFocusPos.copy(this._focusPos);
        } else {
          this.mode = 'free';
        }
      }
    } else if (this.mode === 'following' && this.focus) {
      this.focus.getWorldPosition(this._focusPos);
      this._offset.copy(this._focusPos).sub(this._lastFocusPos);
      this.camera.position.add(this._offset);
      this.controls.target.copy(this._focusPos);
      this._lastFocusPos.copy(this._focusPos);
    }
  }
}
