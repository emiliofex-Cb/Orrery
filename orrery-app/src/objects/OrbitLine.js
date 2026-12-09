import * as THREE from 'three';
import { orbitPointAtE } from '../astro/kepler.js';

const SEGMENTS = 512;

// Escribe los puntos de la órbita muestreando la anomalía excéntrica (buena densidad cerca del perihelio).
// `scale` multiplica la órbita completa (lunas con distancia visual exagerada).
function fillPositions(array, el, scale) {
  const p = new THREE.Vector3();
  for (let k = 0; k < SEGMENTS; k++) {
    orbitPointAtE(el, (k / SEGMENTS) * Math.PI * 2, p);
    array[k * 3] = p.x * scale;
    array[k * 3 + 1] = p.y * scale;
    array[k * 3 + 2] = p.z * scale;
  }
}

export function createOrbitLine(el, color, scale = 1, opacity = 0.5) {
  const positions = new Float32Array(SEGMENTS * 3);
  fillPositions(positions, el, scale);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.LineLoop(geometry, material);
  line.frustumCulled = false;
  return line;
}

/** Reescribe la geometría de una órbita existente con nuevos elementos. */
export function updateOrbitLine(line, el, scale = 1) {
  const attr = line.geometry.attributes.position;
  fillPositions(attr.array, el, scale);
  attr.needsUpdate = true;
}
