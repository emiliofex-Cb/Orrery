import * as THREE from 'three';
import { PLANET_RADIUS_SCALE } from '../config.js';
import { orbitalPosition } from '../astro/kepler.js';
import { createOrbitLine, updateOrbitLine } from './OrbitLine.js';
import { seriesInfo } from './bodyInfo.js';

const SPIN_RAD_PER_SEC = 0.5; // rotación propia decorativa

// Planeta: posición orbital desde una ElementSeries de JPL Horizons, con anillo opcional.
// Las lunas son hijas de `group` (ver Moon.js).
export class Planet {
  constructor(data, series, textures) {
    this.data = data;
    this.id = data.id;
    this.kind = 'planet';
    this.category = 'planet';
    this.nombreEs = data.nombreEs;
    this.series = series;
    this.radius = data.diameterKm * PLANET_RADIUS_SCALE;

    this.group = new THREE.Group(); // posición orbital
    this.group.name = data.id;

    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.radius, 48, 48),
      new THREE.MeshStandardMaterial({ map: textures.load(data.texture), roughness: 1, metalness: 0 }),
    );
    this.mesh.userData.pick = { kind: 'planet', id: data.id, name: data.nombreEs };
    this.group.add(this.mesh);
    this.pickables = [this.mesh];

    if (data.ring) this._createRing(data.ring, textures);

    this.orbit = createOrbitLine(series.at(series.jd[0]).el, data.color);
    this._orbitIndex = -1;
  }

  _createRing(ring, textures) {
    const inner = this.radius * ring.inner;
    const outer = this.radius * ring.outer;
    const geometry = new THREE.RingGeometry(inner, outer, 128);
    // UV radial: u = (distancia − interior) / (exterior − interior)
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let k = 0; k < pos.count; k++) {
      const dist = Math.hypot(pos.getX(k), pos.getY(k));
      uv.setXY(k, (dist - inner) / (outer - inner), 0.5);
    }
    const material = new THREE.MeshStandardMaterial({
      map: textures.load(ring.texture), transparent: true, side: THREE.DoubleSide, alphaTest: 0.05,
    });
    const mesh = new THREE.Mesh(geometry, material);
    // Inclinación axial (no orbital).
    mesh.rotation.x = -Math.PI / 2 + THREE.MathUtils.degToRad(ring.tiltDeg);
    this.group.add(mesh);
  }

  /** Actualiza posición orbital y rotación propia. */
  update(jd, dt) {
    const s = this.series.at(jd);
    orbitalPosition(s.el, s.M, this.group.position);
    this.mesh.rotation.y += dt * SPIN_RAD_PER_SEC;
    if (s.index !== this._orbitIndex) {
      this._orbitIndex = s.index;
      updateOrbitLine(this.orbit, s.el);
    }
  }

  // Interfaz de "foco" para CameraDirector.
  getWorldPosition(out) {
    return this.group.getWorldPosition(out);
  }

  getInfo(jd) {
    return seriesInfo(this.data, this.series, jd);
  }
}
