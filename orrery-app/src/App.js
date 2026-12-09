import * as THREE from 'three';
import { SceneManager } from './core/SceneManager.js';
import { SimClock } from './core/SimClock.js';
import { CameraDirector } from './camera/CameraDirector.js';
import { LABELS, AU, MOON_VISUAL, EPHEMERIS_RANGE } from './config.js';
import { SUN, PLANETS, MOONS, DWARFS, COMETS } from './data/catalog.js';
import { ElementSeries } from './astro/ephemeris.js';
import { createSun } from './objects/Sun.js';
import { createStarfield } from './objects/Starfield.js';
import { Planet } from './objects/Planet.js';
import { Moon } from './objects/Moon.js';
import { SmallBody } from './objects/SmallBody.js';
import { AsteroidBelt } from './objects/AsteroidBelt.js';
import { Picker } from './interaction/Picker.js';
import { MouseInput } from './input/MouseInput.js';
import { HandTracker } from './input/hands/HandTracker.js';
import { HandOverlay } from './input/hands/HandOverlay.js';
import { GestureController } from './input/hands/GestureController.js';
import { InfoPanel } from './ui/InfoPanel.js';
import { Hud } from './ui/Hud.js';
import { BodyLabels } from './ui/BodyLabels.js';

const toHex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const INFO_REFRESH_MS = 500;
const DATE_REFRESH_MS = 250;

// Compone todo el sistema, inyecta dependencias y ejecuta el único bucle de animación.
// data = { ephemeris, neos } cargados de public/data (generados desde NASA/JPL).
export class App {
  constructor(container, data) {
    this.container = container;
    this.data = data;

    this.sceneManager = new SceneManager(container);
    const { scene, camera, controls, renderer } = this.sceneManager;

    // Texturas servidas desde public/textures (respeta la base de Vite).
    const loader = new THREE.TextureLoader();
    const base = import.meta.env.BASE_URL;
    this.textures = {
      load: (file) => {
        const tex = loader.load(`${base}textures/${file}`);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      },
    };

    this.clock = new SimClock();
    this.director = new CameraDirector(camera, controls);

    scene.add(createStarfield());
    this.sun = createSun(this.textures);
    scene.add(this.sun.group);

    // Cuerpos con nombre: id -> cuerpo. Orden: planetas, lunas, enanos, cometas.
    const serie = (id) => new ElementSeries(data.ephemeris.bodies[id].rows);
    this.bodies = new Map();
    this.planets = PLANETS.map((p) => new Planet(p, serie(p.id), this.textures));
    this.planets.forEach((p) => this.bodies.set(p.id, p));
    this.moons = this._createMoons(serie);
    this.moons.forEach((m) => this.bodies.set(m.id, m));
    this.dwarfs = DWARFS.map((d) => new SmallBody(d, serie(d.id), 'dwarf'));
    this.comets = COMETS.map((c) => new SmallBody(c, serie(c.id), 'comet'));
    [...this.dwarfs, ...this.comets].forEach((b) => this.bodies.set(b.id, b));

    for (const planet of this.planets) scene.add(planet.group);
    for (const body of [...this.planets, ...this.dwarfs, ...this.comets]) scene.add(body.orbit);
    for (const body of [...this.dwarfs, ...this.comets]) scene.add(body.group);

    this.belt = new AsteroidBelt(data.neos.data);
    scene.add(this.belt.mesh);

    this.layers = { asteroids: true, dwarfs: true, comets: true, orbits: true };

    // Etiquetas en pantalla: objetivo visible para cuerpos sub-píxel.
    const label = (b, category, color) => ({
      id: b.id, kind: b.kind, category, parentId: b.parentId, name: b.nombreEs, color, focus: b,
    });
    this.labels = new BodyLabels(container, camera, [
      { id: SUN.id, kind: 'sun', category: 'sun', name: SUN.nombreEs, color: LABELS.sunColor, focus: this.sun.focus },
      ...this.planets.map((p) => label(p, 'planet', toHex(p.data.color))),
      ...this.moons.map((m) => label(m, 'moon', toHex(m.data.color))),
      ...this.dwarfs.map((d) => label(d, 'dwarf', toHex(d.data.color))),
      ...this.comets.map((c) => label(c, 'comet', toHex(c.data.color))),
    ], (pick) => this.select(pick));

    // Interacción
    const pickables = [
      this.sun.mesh,
      ...[...this.bodies.values()].flatMap((b) => b.pickables),
    ];
    this.picker = new Picker(camera, pickables, this.labels, this.belt);
    this.mouse = new MouseInput(renderer.domElement, this.picker, (pick) => this.select(pick));

    // UI
    this.infoPanel = new InfoPanel(container);
    this.hud = new Hud(container, {
      onBack: () => this.goOverview(),
      onToggleHands: (wanted) => this.setHands(wanted),
      onTogglePause: () => this.clock.togglePause(),
      onFaster: () => this.clock.faster(),
      onSlower: () => this.clock.slower(),
      onToday: () => this.clock.today(),
      onLayer: (name, visible) => this.setLayer(name, visible),
    });
    this.hud.setDataCredit(`Datos: NASA/JPL Horizons y SBDB · actualizados ${data.ephemeris.fetched}`);
    this.clock.onChange = (c) => this.hud.setSpeed(c.daysPerSecond, c.paused);
    this.hud.setSpeed(this.clock.daysPerSecond, this.clock.paused);

    // Manos
    this.tracker = new HandTracker();
    this.overlay = new HandOverlay(container, this.tracker.video);
    this.gestures = new GestureController({
      director: this.director,
      picker: this.picker,
      clock: this.clock,
      hud: this.hud,
      overlay: this.overlay,
      labels: this.labels,
      onSelect: (pick) => this.select(pick),
      onBack: () => this.goOverview(),
    });
    this.tracker.onResults((result) => {
      this.overlay.draw(result.hands);
      this.gestures.handle(result);
    });

    window.addEventListener('resize', () => {
      this.sceneManager.resize();
      this.labels.measure();
    });

    this.selected = null; // { focus, kind, id, parentId, instanceId }
    this._infoAt = 0;
    this._dateAt = 0;
    this._last = performance.now();
    this._tick = this._tick.bind(this);
  }

  /** Lunas con un factor visual de distancia común por sistema (la más interna a N radios del planeta). */
  _createMoons(serie) {
    const series = new Map(MOONS.map((m) => [m.id, serie(m.id)]));
    const innerA = {};
    for (const m of MOONS) {
      const a = series.get(m.id).a[0];
      innerA[m.parent] = Math.min(innerA[m.parent] ?? Infinity, a);
    }
    return MOONS.map((m) => {
      const parent = this.bodies.get(m.parent);
      const scale = (parent.radius * MOON_VISUAL.innerRadii[m.parent]) / (innerA[m.parent] * AU);
      return new Moon(m, series.get(m.id), parent, scale, this.textures);
    });
  }

  /** Vuela hacia el objeto seleccionado y muestra su información. */
  select(pick) {
    let focus;
    if (pick.kind === 'sun') focus = this.sun.focus;
    else if (pick.kind === 'asteroid') focus = this.belt.getFocus(pick.instanceId);
    else focus = this.bodies.get(pick.id);
    if (!focus) return;

    this.selected = { focus, kind: pick.kind, id: pick.id, parentId: focus.parentId, instanceId: pick.instanceId };
    this.director.flyTo(focus);
    this.labels.setFocused(pick.kind === 'asteroid' ? null : pick.id);
    this._refreshInfo();
    this.hud.setBackVisible(true);
  }

  goOverview() {
    this.selected = null;
    this.director.overview();
    this.labels.setFocused(null);
    this.infoPanel.hide();
    this.hud.setBackVisible(false);
  }

  /** Información del panel: datos del cuerpo + distancias en vivo. */
  _refreshInfo() {
    const sel = this.selected;
    if (!sel) return;
    const jd = this.clock.jd;
    let info;
    if (sel.kind === 'sun') info = { nombreEs: SUN.nombreEs, diameterKm: SUN.diameterKm };
    else if (sel.kind === 'asteroid') info = this.belt.getInfo(sel.instanceId);
    else info = sel.focus.getInfo(jd);

    if (sel.kind !== 'sun') {
      const p = new THREE.Vector3();
      // Las lunas se dibujan con distancia exagerada: usar la posición de su planeta.
      const ref = sel.kind === 'moon' ? this.bodies.get(sel.parentId) : sel.focus;
      ref.getWorldPosition(p);
      info.distSunAu = p.length() / AU;
      if (sel.id !== 'earth' && sel.kind !== 'moon') {
        const earth = new THREE.Vector3();
        this.bodies.get('earth').getWorldPosition(earth);
        info.distEarthAu = p.distanceTo(earth) / AU;
      }
    }
    this.infoPanel.show(info);
  }

  /** Activa o desactiva una capa: asteroides, enanos, cometas u órbitas. */
  setLayer(name, visible) {
    this.layers[name] = visible;
    this.belt.setVisible(this.layers.asteroids);
    this.dwarfs.forEach((b) => b.setVisible(this.layers.dwarfs));
    this.comets.forEach((b) => b.setVisible(this.layers.comets));
    this.labels.setCategoryVisible('dwarf', this.layers.dwarfs);
    this.labels.setCategoryVisible('comet', this.layers.comets);
    for (const b of [...this.planets, ...this.moons]) b.orbit.visible = this.layers.orbits;
    this.dwarfs.forEach((b) => { b.orbit.visible = this.layers.orbits && this.layers.dwarfs; });
    this.comets.forEach((b) => { b.orbit.visible = this.layers.orbits && this.layers.comets; });
  }

  /** Activa o desactiva el control por manos. Devuelve el estado final. */
  async setHands(wanted) {
    if (!wanted) {
      this.tracker.stop();
      this.gestures.reset();
      this.overlay.hide();
      return false;
    }
    this.hud.toast('Iniciando cámara y reconocimiento de manos…');
    try {
      await this.tracker.start();
      this.overlay.show();
      return true;
    } catch (err) {
      console.error(err);
      const camara = err && (err.name === 'NotAllowedError' || err.name === 'NotFoundError');
      this.hud.toast(camara ? 'No se pudo acceder a la cámara' : 'No se pudo iniciar el reconocimiento de manos');
      this.tracker.stop();
      return false;
    }
  }

  start() {
    this._last = performance.now();
    requestAnimationFrame(this._tick);
  }

  _tick(now) {
    requestAnimationFrame(this._tick);
    const dt = Math.min((now - this._last) / 1000, 0.1);
    this._last = now;

    this.clock.update(dt);
    const jd = this.clock.jd;
    for (const planet of this.planets) planet.update(jd, dt);
    for (const moon of this.moons) moon.update(jd);
    for (const body of this.dwarfs) body.update(jd);
    for (const body of this.comets) body.update(jd);
    this.belt.update(jd, this.sceneManager.camera, window.innerHeight);
    this.director.update(dt);
    this.sceneManager.controls.update();
    this.labels.update();
    this.sceneManager.render();

    if (now - this._dateAt > DATE_REFRESH_MS) {
      this._dateAt = now;
      this.hud.setDate(jd, jd < EPHEMERIS_RANGE.startJd || jd > EPHEMERIS_RANGE.endJd);
    }
    if (this.selected && now - this._infoAt > INFO_REFRESH_MS) {
      this._infoAt = now;
      this._refreshInfo();
    }
  }
}
