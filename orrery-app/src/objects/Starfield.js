import * as THREE from 'three';
import { SKY_RADIUS } from '../config.js';

const STAR_COUNT = 4000;

// Estrellas de fondo distribuidas en una esfera.
export function createStarfield() {
  const positions = new Float32Array(STAR_COUNT * 3);
  const v = new THREE.Vector3();
  for (let k = 0; k < STAR_COUNT; k++) {
    v.randomDirection().multiplyScalar(SKY_RADIUS);
    positions.set([v.x, v.y, v.z], k * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false });
  return new THREE.Points(geometry, material);
}
