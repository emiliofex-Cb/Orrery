import { HANDS } from '../../config.js';
import { ema, mapToScreen, palmCenter, pinchRatio } from './handMath.js';

const POSE_FROM_GESTURE = {
  Open_Palm: 'PALM',
  Pointing_Up: 'POINT',
  Closed_Fist: 'FIST',
  Victory: 'VICTORY',
  Thumb_Up: 'THUMB_UP',
  Thumb_Down: 'THUMB_DOWN',
};

const LABELS = {
  PALM: 'Rotar',
  PINCH: 'Zoom',
  POINT: 'Apuntar',
  FIST: 'Regresar…',
  VICTORY: 'Pausa',
  THUMB_UP: 'Más rápido',
  THUMB_DOWN: 'Más lento',
};

const newSlot = () => ({ active: 'NONE', cand: 'NONE', n: 0, pinch: false, sm: null });

// Máquina de estados de gestos → acciones sobre cámara, selección, reloj y HUD.
// Todas las dependencias se inyectan; no conoce objetos de la escena.
export class GestureController {
  /**
   * deps: { director, picker, clock, hud, overlay, labels?, onSelect(pick), onBack() }
   * labels (opcional): objeto con setHover(id | null) para resaltar la etiqueta apuntada.
   */
  constructor(deps) {
    Object.assign(this, deps);
    this.reset();
  }

  reset() {
    this.slots = [newSlot(), newSlot()];
    this.lastSeen = 0;
    this.frame = 0;
    this.cooldownUntil = 0;
    this.primaryPose = 'NONE';
    this.twoHands = false;
    this.prevDist = null;
    this.dwell = null;        // { key, since }
    this.dwellPick = null;
    this.fistSince = null;
    this.repeatAt = 0;
    this.hud.setGesture('');
    this.overlay.hideCursor();
    this.labels?.setHover(null);
  }

  /** Recibe { hands, timestamp } de HandTracker en cada frame de video. */
  handle({ hands, timestamp: t }) {
    if (hands.length === 0) {
      if (t - this.lastSeen > HANDS.lostMs && this.lastSeen !== 0) this.reset();
      return;
    }
    this.lastSeen = t;
    this.frame++;

    // Clasificación y estabilidad por mano.
    hands.slice(0, 2).forEach((hand, k) => this._classify(this.slots[k], hand));
    for (let k = hands.length; k < 2; k++) this.slots[k] = newSlot();

    const both = hands.length >= 2
      && this._isZoomPose(this.slots[0].active) && this._isZoomPose(this.slots[1].active);

    if (both) {
      this._bimanualZoom(hands);
      this.hud.setGesture(LABELS.PINCH);
      this.overlay.hideCursor();
      this.primaryPose = 'NONE';
      this._resetSingleTimers();
      return;
    }
    if (this.twoHands) { this.prevDist = null; this.twoHands = false; }

    // Mano principal: la primera con pose estable distinta de NONE.
    let k = hands.slice(0, 2).findIndex((_, idx) => this.slots[idx].active !== 'NONE');
    if (k < 0) k = 0;
    const slot = this.slots[k];
    const hand = hands[k];
    const pose = slot.active;

    if (pose !== this.primaryPose) {
      this._resetSingleTimers();
      this._onPoseEnter(pose, t);
      this.primaryPose = pose;
    }

    this.hud.setGesture(LABELS[pose] || '');
    switch (pose) {
      case 'PALM': this._rotate(slot, hand); this.overlay.hideCursor(); break;
      case 'PINCH': this._pinchZoom(slot, hand); this.overlay.hideCursor(); break;
      case 'POINT': this._point(hand, t); break;
      case 'FIST': this._fist(hand, t); break;
      case 'THUMB_UP':
      case 'THUMB_DOWN':
        this._repeatSpeed(pose, t);
        this.overlay.hideCursor();
        break;
      default: this.overlay.hideCursor();
    }
  }

  _isZoomPose(p) {
    return p === 'PALM' || p === 'PINCH';
  }

  _classify(slot, hand) {
    const ratio = pinchRatio(hand.landmarks);
    slot.pinch = ratio < (slot.pinch ? HANDS.pinchExit : HANDS.pinchEnter);
    let raw = 'NONE';
    if (slot.pinch) raw = 'PINCH';
    else if (hand.score >= HANDS.minScore) raw = POSE_FROM_GESTURE[hand.gesture] || 'NONE';

    if (raw === slot.cand) slot.n++;
    else { slot.cand = raw; slot.n = 1; }

    if (slot.n >= HANDS.stableFrames && slot.active !== raw) {
      slot.active = raw;
      slot.sm = null; // cambiar de pose reinicia anclas
    }
  }

  _resetSingleTimers() {
    this.dwell = null;
    this.dwellPick = null;
    this.fistSince = null;
    this.repeatAt = 0;
    this.labels?.setHover(null);
  }

  _onPoseEnter(pose, t) {
    if (pose === 'VICTORY' && t >= this.cooldownUntil) {
      this.clock.togglePause();
      this.cooldownUntil = t + HANDS.cooldownMs;
    } else if (pose === 'THUMB_UP' || pose === 'THUMB_DOWN') {
      if (pose === 'THUMB_UP') this.clock.faster(); else this.clock.slower();
      this.repeatAt = t + HANDS.repeatMs;
    } else if (pose === 'FIST') {
      this.fistSince = t;
    }
  }

  _rotate(slot, hand) {
    const cur = ema(slot.sm, palmCenter(hand.landmarks), HANDS.emaAlpha);
    const prev = slot.sm;
    slot.sm = cur;
    if (!prev) return;
    const dx = cur.x - prev.x, dy = cur.y - prev.y;
    if (Math.hypot(dx, dy) > HANDS.deadzone) {
      this.director.rotate(-dx * HANDS.rotateGain, -dy * HANDS.rotateGain * 0.6);
    }
  }

  _pinchZoom(slot, hand) {
    const lm = hand.landmarks;
    const mid = { x: 1 - (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 };
    const cur = ema(slot.sm, mid, HANDS.emaAlpha);
    const prev = slot.sm;
    slot.sm = cur;
    if (!prev) return;
    const dy = cur.y - prev.y;
    if (Math.abs(dy) > HANDS.deadzone) this.director.zoom(Math.exp(dy * HANDS.zoomGain));
  }

  _bimanualZoom(hands) {
    const pts = [0, 1].map((k) => {
      this.slots[k].sm = ema(this.slots[k].sm, palmCenter(hands[k].landmarks), HANDS.emaAlpha);
      return this.slots[k].sm;
    });
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (this.prevDist !== null && Math.abs(dist - this.prevDist) > HANDS.deadzone && dist > 1e-4) {
      this.director.zoom(this.prevDist / dist);
    }
    this.prevDist = dist;
    this.twoHands = true;
  }

  _point(hand, t) {
    const tip = hand.landmarks[8];
    const p = mapToScreen(1 - tip.x, tip.y, HANDS.cursorMargin);
    const sx = p.x * window.innerWidth;
    const sy = p.y * window.innerHeight;
    let progress = 0;

    if (t < this.cooldownUntil) {
      this.overlay.setCursor(sx, sy, 0);
      return;
    }

    if (this.frame % HANDS.pickEveryNFrames === 0) {
      const pick = this.picker.pick(p.x * 2 - 1, -(p.y * 2 - 1));
      const key = pick ? `${pick.kind}:${pick.id}` : null;
      if (!key) { this.dwell = null; this.dwellPick = null; }
      else if (!this.dwell || this.dwell.key !== key) { this.dwell = { key, since: t }; this.dwellPick = pick; }
      this.labels?.setHover(pick && pick.kind !== 'asteroid' ? pick.id : null);
    }

    if (this.dwell) {
      progress = Math.min((t - this.dwell.since) / HANDS.dwellMs, 1);
      if (progress >= 1) {
        const pick = this.dwellPick;
        this.dwell = null;
        this.dwellPick = null;
        this.cooldownUntil = t + HANDS.cooldownMs;
        progress = 0;
        this.labels?.setHover(null);
        this.onSelect(pick);
      }
    }
    this.overlay.setCursor(sx, sy, progress);
  }

  _fist(hand, t) {
    const c = palmCenter(hand.landmarks);
    const p = mapToScreen(c.x, c.y, HANDS.cursorMargin);
    const progress = this.fistSince === null ? 0 : Math.min((t - this.fistSince) / HANDS.fistHoldMs, 1);
    this.overlay.setCursor(p.x * window.innerWidth, p.y * window.innerHeight, progress);
    if (progress >= 1 && t >= this.cooldownUntil) {
      this.cooldownUntil = t + HANDS.cooldownMs;
      this.fistSince = null;
      this.onBack();
    }
  }

  _repeatSpeed(pose, t) {
    if (this.repeatAt && t >= this.repeatAt) {
      if (pose === 'THUMB_UP') this.clock.faster(); else this.clock.slower();
      this.repeatAt = t + HANDS.repeatMs;
    }
  }
}
