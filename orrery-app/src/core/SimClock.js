import { SIM } from '../config.js';
import { jdFromDate } from '../astro/ephemeris.js';

// Reloj de simulación: tiempo simulado como fecha juliana real, con pausa y velocidad ajustable.
export class SimClock {
  constructor() {
    this.jd = jdFromDate(new Date());
    this.daysPerSecond = SIM.defaultDaysPerSecond;
    this.paused = false;
    this.onChange = null; // callback opcional: (clock) => void
  }

  update(dtSec) {
    if (!this.paused) this.jd += dtSec * this.daysPerSecond;
  }

  /** Vuelve a la fecha actual. */
  today() {
    this.jd = jdFromDate(new Date());
    this._emit();
  }

  togglePause() {
    this.paused = !this.paused;
    this._emit();
  }

  faster() {
    this._setSpeed(this.daysPerSecond * 2);
  }

  slower() {
    this._setSpeed(this.daysPerSecond / 2);
  }

  _setSpeed(value) {
    this.daysPerSecond = Math.min(SIM.max, Math.max(SIM.min, value));
    this._emit();
  }

  _emit() {
    if (this.onChange) this.onChange(this);
  }
}
