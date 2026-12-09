import { DrawingUtils, GestureRecognizer } from '@mediapipe/tasks-vision';
import { HANDS } from '../../config.js';

// Miniatura de la webcam con el esqueleto de la mano y el cursor de apuntado.
export class HandOverlay {
  constructor(container, video) {
    this.panel = document.createElement('div');
    this.panel.className = 'hand-overlay';
    this.panel.hidden = true;

    this.canvas = document.createElement('canvas');
    this.canvas.width = HANDS.video.width;
    this.canvas.height = HANDS.video.height;
    this.ctx = this.canvas.getContext('2d');
    this.drawing = new DrawingUtils(this.ctx);

    this.panel.append(video, this.canvas);
    container.appendChild(this.panel);

    this.cursor = document.createElement('div');
    this.cursor.className = 'hand-cursor';
    this.cursor.hidden = true;
    container.appendChild(this.cursor);
  }

  show() {
    this.panel.hidden = false;
  }

  hide() {
    this.panel.hidden = true;
    this.clear();
    this.hideCursor();
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Dibuja el esqueleto de todas las manos detectadas. */
  draw(hands) {
    this.clear();
    for (const hand of hands) {
      this.drawing.drawConnectors(hand.landmarks, GestureRecognizer.HAND_CONNECTIONS, {
        color: '#6ea8ff', lineWidth: 3,
      });
      this.drawing.drawLandmarks(hand.landmarks, { color: '#ffffff', fillColor: '#ff5577', lineWidth: 1, radius: 3 });
    }
  }

  /** x, y en píxeles de pantalla; progress en 0..1. */
  setCursor(x, y, progress = 0) {
    this.cursor.hidden = false;
    this.cursor.style.transform = `translate(${x}px, ${y}px)`;
    this.cursor.style.setProperty('--p', String(progress));
  }

  hideCursor() {
    this.cursor.hidden = true;
  }
}
