import * as THREE from 'three';
import { LABELS } from '../config.js';

// Etiquetas en pantalla (punto + nombre) sobre cada cuerpo. Sirven de objetivo
// grande para el ratón y el cursor de mano, porque los planetas a escala son sub-píxel.
// bodies: [{ id, kind, category, parentId?, name, color, focus }] con focus.radius y focus.getWorldPosition(out).
// Las lunas sólo se muestran cuando el foco es su planeta o una luna hermana.
// Si el cuerpo ya se ve grande (radio en pantalla > LABELS.dotPx) se oculta el punto
// y el nombre va debajo del disco para no taparlo.
export class BodyLabels {
  constructor(container, camera, bodies, onSelect) {
    this.camera = camera;
    this._pos = new THREE.Vector3();
    this._hoverId = null;
    this._focusId = null;
    this._focusParent = null;
    this._hiddenCategories = new Set();

    this.layer = document.createElement('div');
    this.layer.className = 'body-labels';

    this.items = bodies.map((body) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'body-label';
      if (['moon', 'dwarf', 'comet'].includes(body.category)) el.classList.add('is-minor');
      el.style.setProperty('--c', body.color);
      const name = document.createElement('span');
      name.className = 'body-label__name';
      name.textContent = body.name;
      const dot = document.createElement('span');
      dot.className = 'body-label__dot';
      el.append(name, dot);
      el.addEventListener('click', () => onSelect({ kind: body.kind, id: body.id, name: body.name }));
      this.layer.appendChild(el);
      return { body, el, left: 0, top: 0, w: 0, h: 0, visible: false, focused: false };
    });

    container.appendChild(this.layer);
    this.measure();
  }

  /** Mide el tamaño de cada etiqueta (al crear y en resize). */
  measure() {
    for (const item of this.items) {
      const wasHidden = item.el.hidden;
      item.el.hidden = false;
      item.w = item.el.offsetWidth;
      item.h = item.el.offsetHeight;
      item.el.hidden = wasHidden;
    }
  }

  /** Proyecta cada cuerpo a pantalla. Se llama una vez por frame tras controls.update(). */
  update() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Píxeles por unidad de mundo a distancia 1.
    const pxPerUnit = h / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    for (const item of this.items) {
      item.body.focus.getWorldPosition(this._pos);
      const dist = this._pos.distanceTo(this.camera.position);
      this._pos.project(this.camera);
      item.visible = !item.focused && this._pos.z < 1 && this._shown(item.body);
      item.el.hidden = !item.visible;
      if (!item.visible) continue;
      const sx = ((this._pos.x + 1) / 2) * w;
      const sy = ((1 - this._pos.y) / 2) * h;
      const pr = (item.body.focus.radius * pxPerUnit) / dist; // radio en pantalla
      const large = pr > LABELS.dotPx;
      if (large !== item.large) {
        item.large = large;
        item.el.classList.toggle('is-large', large);
        item.h = item.el.offsetHeight;
      }
      item.left = sx - item.w / 2;
      // Pequeño: el punto queda sobre el centro y el nombre encima. Grande: nombre bajo el disco.
      item.top = large ? sy + pr + LABELS.gapPx : sy + LABELS.dotPx / 2 - item.h;
      item.el.style.transform = `translate(${item.left}px, ${item.top}px)`;
    }
  }

  _shown(body) {
    if (this._hiddenCategories.has(body.category)) return false;
    if (body.category === 'moon') return body.parentId === this._focusParent;
    return true;
  }

  /** Oculta la etiqueta del cuerpo enfocado (null = ninguno). */
  setFocused(id) {
    this._focusId = id;
    const focused = this.items.find((item) => item.body.id === id);
    this._focusParent = focused ? (focused.body.parentId ?? focused.body.id) : null;
    for (const item of this.items) item.focused = item.body.id === id;
  }

  /** Muestra u oculta todas las etiquetas de una categoría (capas del HUD). */
  setCategoryVisible(category, visible) {
    if (visible) this._hiddenCategories.delete(category);
    else this._hiddenCategories.add(category);
  }

  /** Resalta la etiqueta apuntada por la mano (null = ninguna). */
  setHover(id) {
    if (id === this._hoverId) return;
    this._hoverId = id;
    for (const item of this.items) item.el.classList.toggle('is-hover', item.body.id === id);
  }

  /** Devuelve { kind, id, name } de la etiqueta más cercana que contiene (px, py), o null. */
  hitTest(px, py) {
    const pad = LABELS.hitPaddingPx;
    let best = null;
    let bestDist = Infinity;
    for (const item of this.items) {
      if (!item.visible) continue;
      if (px < item.left - pad || px > item.left + item.w + pad) continue;
      if (py < item.top - pad || py > item.top + item.h + pad) continue;
      const d = Math.hypot(px - (item.left + item.w / 2), py - (item.top + item.h / 2));
      if (d < bestDist) { bestDist = d; best = item.body; }
    }
    return best && { kind: best.kind, id: best.id, name: best.name };
  }
}
