const LEGEND = [
  ['Palma abierta', 'mover para rotar la vista'],
  ['Pinza (pulgar + índice)', 'subir/bajar la mano para acercar/alejar'],
  ['Dos manos', 'separarlas acerca, juntarlas aleja'],
  ['Índice arriba', 'apuntar a un planeta o su etiqueta y mantener para acercarte'],
  ['Puño sostenido', 'regresar a la vista general'],
  ['Victoria (V)', 'pausar / reanudar'],
  ['Pulgar arriba / abajo', 'más rápido / más lento'],
];

import { dateFromJd } from '../astro/ephemeris.js';

const LAYERS = [
  ['asteroids', 'Asteroides (NEO)'],
  ['dwarfs', 'Planetas enanos'],
  ['comets', 'Cometas'],
  ['orbits', 'Órbitas'],
];

// Interfaz de usuario superpuesta: botones, fecha, velocidad, gesto actual, capas, leyenda y avisos.
// handlers: { onBack, onToggleHands(wanted) => Promise<boolean>, onTogglePause, onFaster, onSlower,
//             onToday, onLayer(name, visible) }
export class Hud {
  constructor(container, handlers) {
    this.handlers = handlers;
    this._toastTimer = null;
    this._lastDateText = '';

    this.backBtn = this._button('← Regresar', 'hud-btn hud-back', () => handlers.onBack());
    this.backBtn.hidden = true;

    const controls = document.createElement('div');
    controls.className = 'hud-controls';

    this.gestureEl = document.createElement('div');
    this.gestureEl.className = 'hud-gesture';

    this.speedEl = document.createElement('div');
    this.speedEl.className = 'hud-speed';

    this.dateEl = document.createElement('div');
    this.dateEl.className = 'hud-speed hud-date';

    this.rangeEl = document.createElement('div');
    this.rangeEl.className = 'hud-range-warning';
    this.rangeEl.textContent = 'Fuera del rango de efemérides: precisión reducida';
    this.rangeEl.hidden = true;

    this.todayBtn = this._button('Hoy', 'hud-btn', () => handlers.onToday());
    this.todayBtn.title = 'Volver a la fecha actual';

    this.layersBtn = this._button('Capas', 'hud-btn', () => { this.layersEl.hidden = !this.layersEl.hidden; });
    this.layersEl = document.createElement('div');
    this.layersEl.className = 'hud-legend hud-layers';
    this.layersEl.hidden = true;
    for (const [name, text] of LAYERS) {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = true;
      box.addEventListener('change', () => handlers.onLayer(name, box.checked));
      label.append(box, ` ${text}`);
      this.layersEl.appendChild(label);
    }

    this.creditEl = document.createElement('div');
    this.creditEl.className = 'hud-credit';

    this.pauseBtn = this._button('⏯', 'hud-btn', () => handlers.onTogglePause());
    this.pauseBtn.title = 'Pausa (Espacio)';

    this.handsBtn = this._button('✋ Control por manos', 'hud-btn', () => this._toggleHands());
    this.handsBtn.setAttribute('aria-pressed', 'false');

    this.helpBtn = this._button('?', 'hud-btn', () => { this.legend.hidden = !this.legend.hidden; });
    this.helpBtn.title = 'Gestos disponibles';

    controls.append(
      this.gestureEl, this.dateEl, this.speedEl, this.todayBtn, this.pauseBtn, this.layersBtn, this.handsBtn, this.helpBtn,
    );

    this.legend = document.createElement('div');
    this.legend.className = 'hud-legend';
    this.legend.hidden = true;
    const h = document.createElement('h4');
    h.textContent = 'Gestos de mano';
    const ul = document.createElement('ul');
    for (const [gesto, accion] of LEGEND) {
      const li = document.createElement('li');
      const b = document.createElement('strong');
      b.textContent = gesto;
      li.append(b, `: ${accion}`);
      ul.appendChild(li);
    }
    this.legend.append(h, ul);

    container.append(this.backBtn, controls, this.legend, this.layersEl, this.rangeEl, this.creditEl);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') { e.preventDefault(); handlers.onTogglePause(); }
      else if (e.key === '+' || e.key === '=') handlers.onFaster();
      else if (e.key === '-' || e.key === '_') handlers.onSlower();
      else if (e.key === 'Escape') handlers.onBack();
    });
  }

  _button(text, className, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.className = className;
    b.addEventListener('click', onClick);
    return b;
  }

  async _toggleHands() {
    const wanted = this.handsBtn.getAttribute('aria-pressed') !== 'true';
    this.handsBtn.disabled = true;
    try {
      const actual = await this.handlers.onToggleHands(wanted);
      this.setHandsActive(actual);
    } finally {
      this.handsBtn.disabled = false;
    }
  }

  setHandsActive(active) {
    this.handsBtn.setAttribute('aria-pressed', String(active));
  }

  setBackVisible(visible) {
    this.backBtn.hidden = !visible;
  }

  setSpeed(daysPerSecond, paused) {
    const v = daysPerSecond >= 10 ? Math.round(daysPerSecond) : daysPerSecond.toFixed(1);
    this.speedEl.textContent = paused ? `Pausa · ×${v} días/s` : `×${v} días/s`;
  }

  /** Fecha simulada (se llama varias veces por segundo) y aviso de fuera de rango. */
  setDate(jd, outOfRange) {
    const text = dateFromJd(jd).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    if (text !== this._lastDateText) {
      this._lastDateText = text;
      this.dateEl.textContent = text;
    }
    this.rangeEl.hidden = !outOfRange;
  }

  setDataCredit(text) {
    this.creditEl.textContent = text;
  }

  setGesture(label) {
    this.gestureEl.textContent = label || '';
  }

  toast(msg) {
    const el = document.createElement('div');
    el.className = 'hud-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }
}
