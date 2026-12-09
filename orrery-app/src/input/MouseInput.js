const CLICK_MAX_MOVE_PX = 5;

// Distingue click de arrastre (OrbitControls) y selecciona con el Picker.
export class MouseInput {
  constructor(element, picker, onSelect) {
    this.element = element;
    this.picker = picker;
    this.onSelect = onSelect;
    this._down = null;

    this._onDown = (e) => {
      if (e.button !== 0) return;
      this._down = { x: e.clientX, y: e.clientY };
    };
    this._onUp = (e) => {
      if (!this._down) return;
      const moved = Math.hypot(e.clientX - this._down.x, e.clientY - this._down.y);
      this._down = null;
      if (moved >= CLICK_MAX_MOVE_PX) return;
      const rect = this.element.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const pick = this.picker.pick(ndcX, ndcY);
      if (pick) this.onSelect(pick);
    };

    element.addEventListener('pointerdown', this._onDown);
    element.addEventListener('pointerup', this._onUp);
  }

  dispose() {
    this.element.removeEventListener('pointerdown', this._onDown);
    this.element.removeEventListener('pointerup', this._onUp);
  }
}
