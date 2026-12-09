import * as THREE from 'three';
import { PLANET_RADIUS_SCALE, MOON_VISUAL } from '../config.js';
import { orbitalPosition } from '../astro/kepler.js';
import { createOrbitLine, updateOrbitLine } from './OrbitLine.js';
import { seriesInfo } from './bodyInfo.js';

// Luna real: posición angular, fase e inclinación reales (elementos de Horizons respecto a su planeta).
// La distancia se multiplica por `distanceScale` (factor visual común a todo el sistema del planeta).
export class Moon {
  constructor(data, series, parent, distanceScale, textures) {
    this.data = data;
    this.id = data.id;
    this.kind = 'moon';
    this.category = 'moon';
    this.nombreEs = data.nombreEs;
    this.parent = parent;
    this.parentId = parent.id;
    this.series = series;
    this.distanceScale = distanceScale;
    this.radius = Math.max(data.diameterKm * PLANET_RADIUS_SCALE, parent.radius * MOON_VISUAL.minRadiusRatio);

    const material = new THREE.MeshStandardMaterial(
      data.texture
        ? { map: textures.load(data.texture), roughness: 1, metalness: 0 }
        : { color: data.color, roughness: 1, metalness: 0 },
    );
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 24, 24), material);
    this.mesh.userData.pick = { kind: 'moon', id: data.id, name: data.nombreEs };
    parent.group.add(this.mesh);
    this.pickables = [this.mesh];

    this.orbit = createOrbitLine(series.at(series.jd[0]).el, data.color, distanceScale, 0.3);
    parent.group.add(this.orbit);
    this._orbitIndex = -1;
  }

  update(jd) {
    const s = this.series.at(jd);
    orbitalPosition(s.el, s.M, this.mesh.position).multiplyScalar(this.distanceScale);
    if (s.index !== this._orbitIndex) {
      this._orbitIndex = s.index;
      updateOrbitLine(this.orbit, s.el, this.distanceScale);
    }
  }

  getWorldPosition(out) {
    return this.mesh.getWorldPosition(out);
  }

  getInfo(jd) {
    return seriesInfo(this.data, this.series, jd);
  }
}
