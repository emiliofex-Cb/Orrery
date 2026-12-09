import * as THREE from 'three';
import { AU, JD_REF, ASTEROID_SIZE, NEO_COLORS, NEO_PICK_PX } from '../config.js';
import { orbitalPosition } from '../astro/kepler.js';

const DEG = Math.PI / 180;
const ALBEDO_DEFAULT = 0.14;

// Diámetro (km) estimado a partir de la magnitud absoluta H con albedo típico.
export const estimateDiameterKm = (H) => (1329 / Math.sqrt(ALBEDO_DEFAULT)) * Math.pow(10, -H / 5);

const VERTEX = /* glsl */ `
  uniform float uDays;      // jd - JD_REF
  uniform float uAU;
  uniform float uMinPx;     // tamaño mínimo en pantalla (radio, px)
  uniform float uPxPerUnit; // px por unidad de mundo a distancia 1
  attribute vec4 aEl0;      // a, e, i, node
  attribute vec4 aEl1;      // argPeri, M0, n, época - JD_REF
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vLight;

  const float PI = 3.14159265358979;

  void main() {
    float a = aEl0.x, e = aEl0.y, inc = aEl0.z, node = aEl0.w;
    float w = aEl1.x, M = aEl1.y + aEl1.z * (uDays - aEl1.w);
    // Kepler: normaliza M y resuelve con Newton.
    M = mod(M + PI, 2.0 * PI) - PI;
    float E = e < 0.8 ? M : (M >= 0.0 ? PI : -PI);
    for (int k = 0; k < 8; k++) {
      E -= (E - e * sin(E) - M) / (1.0 - e * cos(E));
    }
    float xp = a * (cos(E) - e);
    float yp = a * sqrt(1.0 - e * e) * sin(E);
    float cw = cos(w), sw = sin(w), cN = cos(node), sN = sin(node), cI = cos(inc), sI = sin(inc);
    float xo = xp * cw - yp * sw;
    float yo = xp * sw + yp * cw;
    float xe = xo * cN - yo * cI * sN;
    float ye = xo * sN + yo * cI * cN;
    float ze = yo * sI;
    vec3 center = vec3(xe, ze, -ye) * uAU;

    // Radio mínimo en pantalla para que sigan siendo visibles desde lejos.
    float dist = length((viewMatrix * vec4(center, 1.0)).xyz);
    float radius = max(aSize, uMinPx * dist / uPxPerUnit);

    vec3 world = center + position * radius;
    vLight = max(dot(normalize(normal), normalize(-center)), 0.0) * 0.75 + 0.25;
    vColor = aColor;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vLight;
  void main() {
    gl_FragColor = vec4(vColor * vLight, 1.0);
  }
`;

// NEOs de JPL SBDB: un único draw call; la ecuación de Kepler se resuelve en el vertex shader.
// rows: [name, epoch, e, a, i, om, w, ma, n, H, diameter, pha]
export class AsteroidBelt {
  constructor(rows) {
    this.rows = rows;
    this.count = rows.length;
    this.jd = 0;

    // Elementos en radianes para la CPU (selección y foco).
    this.elements = rows.map((r) => ({ a: r[3], e: r[2], i: r[4] * DEG, node: r[5] * DEG, argPeri: r[6] * DEG }));
    this.M0 = rows.map((r) => r[7] * DEG);
    this.n = rows.map((r) => r[8] * DEG);
    this.epoch = rows.map((r) => r[1]);
    this.diameters = rows.map((r) => (r[10] !== null ? r[10] : estimateDiameterKm(r[9])));
    this.sizes = this.diameters.map((d) => THREE.MathUtils.clamp(d * ASTEROID_SIZE.perKm, ASTEROID_SIZE.min, ASTEROID_SIZE.max));

    const base = new THREE.IcosahedronGeometry(1, 0);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = base.index;
    geometry.setAttribute('position', base.attributes.position);
    geometry.setAttribute('normal', base.attributes.normal);
    geometry.instanceCount = this.count;

    const el0 = new Float32Array(this.count * 4);
    const el1 = new Float32Array(this.count * 4);
    const size = new Float32Array(this.count);
    const color = new Float32Array(this.count * 3);
    const normal = new THREE.Color(NEO_COLORS.normal);
    const pha = new THREE.Color(NEO_COLORS.pha);
    rows.forEach((r, k) => {
      const el = this.elements[k];
      el0.set([el.a, el.e, el.i, el.node], k * 4);
      el1.set([el.argPeri, this.M0[k], this.n[k], this.epoch[k] - JD_REF], k * 4);
      size[k] = this.sizes[k];
      const c = r[11] ? pha : normal;
      color.set([c.r, c.g, c.b], k * 3);
    });
    geometry.setAttribute('aEl0', new THREE.InstancedBufferAttribute(el0, 4));
    geometry.setAttribute('aEl1', new THREE.InstancedBufferAttribute(el1, 4));
    geometry.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 1));
    geometry.setAttribute('aColor', new THREE.InstancedBufferAttribute(color, 3));

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uDays: { value: 0 },
        uAU: { value: AU },
        uMinPx: { value: 1.2 },
        uPxPerUnit: { value: 800 },
      },
    });
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;

    this._pos = new Float32Array(this.count * 3);
    this._posJd = null;
    this._v = new THREE.Vector3();
  }

  /** Fija la fecha simulada y los parámetros de cámara para el tamaño mínimo en pantalla. */
  update(jd, camera, viewportHeight) {
    this.jd = jd;
    this.material.uniforms.uDays.value = jd - JD_REF;
    this.material.uniforms.uPxPerUnit.value = viewportHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  }

  setVisible(v) {
    this.mesh.visible = v;
  }

  /** Posición (ejes three) de la instancia `id` en la fecha `jd`. */
  positionOf(id, jd, out) {
    return orbitalPosition(this.elements[id], this.M0[id] + this.n[id] * (jd - this.epoch[id]), out);
  }

  _refreshPositions() {
    if (this._posJd === this.jd) return;
    this._posJd = this.jd;
    for (let k = 0; k < this.count; k++) {
      this.positionOf(k, this.jd, this._v);
      this._pos[k * 3] = this._v.x;
      this._pos[k * 3 + 1] = this._v.y;
      this._pos[k * 3 + 2] = this._v.z;
    }
  }

  /** Instancia más cercana a (px, py) en pantalla dentro de NEO_PICK_PX, o null. */
  pickScreen(px, py, camera, width, height) {
    if (!this.mesh.visible) return null;
    this._refreshPositions();
    let best = -1;
    let bestD = NEO_PICK_PX;
    for (let k = 0; k < this.count; k++) {
      this._v.set(this._pos[k * 3], this._pos[k * 3 + 1], this._pos[k * 3 + 2]).project(camera);
      if (this._v.z > 1) continue;
      const d = Math.hypot(((this._v.x + 1) / 2) * width - px, ((1 - this._v.y) / 2) * height - py);
      if (d < bestD) { bestD = d; best = k; }
    }
    return best < 0 ? null : { kind: 'asteroid', id: `asteroid-${best}`, name: this.rows[best][0], instanceId: best };
  }

  /** Foco para CameraDirector que sigue a una instancia concreta. */
  getFocus(id) {
    return {
      radius: this.sizes[id],
      getWorldPosition: (out) => this.positionOf(id, this.jd, out),
    };
  }

  getInfo(id) {
    const r = this.rows[id];
    return {
      name: r[0],
      a: r[3],
      e: r[2],
      i: r[4],
      periodDays: 360 / r[8],
      diameterKm: this.diameters[id],
      diameterEstimated: r[10] === null,
      H: r[9],
      pha: Boolean(r[11]),
      epochJd: r[1],
      source: 'JPL SBDB',
    };
  }
}
