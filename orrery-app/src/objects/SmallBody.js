import * as THREE from 'three';
import { AU, PLANET_RADIUS_SCALE, SMALL_BODY, COMET_TAIL } from '../config.js';
import { orbitalPosition } from '../astro/kepler.js';
import { createOrbitLine, updateOrbitLine } from './OrbitLine.js';
import { seriesInfo } from './bodyInfo.js';

const DOWN = new THREE.Vector3(0, -1, 0);

// Planeta enano o cometa con elementos de Horizons. Los cometas llevan una cola anti-solar.
export class SmallBody {
  constructor(data, series, kind) {
    this.data = data;
    this.id = data.id;
    this.kind = kind; // 'dwarf' o 'comet'
    this.category = kind;
    this.nombreEs = data.nombreEs;
    this.series = series;
    this.radius = Math.max(data.diameterKm * PLANET_RADIUS_SCALE, SMALL_BODY.minRadius);

    this.group = new THREE.Group();
    this.group.name = data.id;
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.radius, 24, 24),
      new THREE.MeshStandardMaterial({
        color: data.color, roughness: 1, emissive: data.color, emissiveIntensity: kind === 'comet' ? 0.6 : 0.15,
      }),
    );
    this.mesh.userData.pick = { kind, id: data.id, name: data.nombreEs };
    this.group.add(this.mesh);
    this.pickables = [this.mesh];

    this.orbit = createOrbitLine(series.at(series.jd[0]).el, data.color, 1, kind === 'comet' ? 0.22 : 0.35);
    this._orbitIndex = -1;
    this._layerVisible = true;

    this.tail = null;
    if (kind === 'comet') {
      // Cono con el ápice en el núcleo y la base lejos del Sol.
      const geometry = new THREE.ConeGeometry(0.5, 1, 16, 1, true);
      geometry.translate(0, -0.5, 0);
      this.tail = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        color: data.color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide,
      }));
      this.group.add(this.tail);
    }
    this._dir = new THREE.Vector3();
  }

  update(jd) {
    const s = this.series.at(jd);
    orbitalPosition(s.el, s.M, this.group.position);
    if (s.index !== this._orbitIndex) {
      this._orbitIndex = s.index;
      updateOrbitLine(this.orbit, s.el);
    }
    if (this.tail) this._updateTail();
  }

  _updateTail() {
    const dist = this.group.position.length();
    const rAu = dist / AU;
    // La cola sólo aparece cerca del Sol (sublimación).
    this.tail.visible = this._layerVisible && rAu <= COMET_TAIL.maxR && dist > 1e-6;
    if (!this.tail.visible) return;
    const len = Math.min(COMET_TAIL.maxLen, COMET_TAIL.k / (rAu * rAu));
    this._dir.copy(this.group.position).divideScalar(dist);
    this.tail.quaternion.setFromUnitVectors(DOWN, this._dir);
    this.tail.scale.set(len * 0.12, len, len * 0.12);
  }

  getWorldPosition(out) {
    return this.group.getWorldPosition(out);
  }

  getInfo(jd) {
    return seriesInfo(this.data, this.series, jd);
  }

  /** Visibilidad por capa (cuerpo y cola; la órbita la gestiona App junto con la capa de órbitas). */
  setVisible(v) {
    this._layerVisible = v;
    this.group.visible = v;
  }
}
