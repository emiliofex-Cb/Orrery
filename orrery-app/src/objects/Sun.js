import * as THREE from 'three';
import { SUN_RADIUS } from '../config.js';
import { SUN } from '../data/catalog.js';

// Sol: malla emisiva (MeshBasicMaterial) + PointLight sin atenuación.
export function createSun(textures) {
  const geometry = new THREE.SphereGeometry(SUN_RADIUS, 48, 48);
  const material = new THREE.MeshBasicMaterial({ map: textures.load(SUN.texture) });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.pick = { kind: 'sun', id: SUN.id, name: SUN.nombreEs };

  const light = new THREE.PointLight(0xffffff, 3, 0, 0);

  const group = new THREE.Group();
  group.add(mesh, light);

  // Objeto "foco" para CameraDirector.
  const focus = {
    radius: SUN_RADIUS,
    getWorldPosition: (out) => mesh.getWorldPosition(out),
  };

  return { group, mesh, light, focus };
}
