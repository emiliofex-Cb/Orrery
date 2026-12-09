import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';
import { HANDS } from '../../config.js';

// Webcam + GestureRecognizer de MediaPipe (todo local, sin CDN en runtime).
export class HandTracker {
  constructor() {
    this.video = document.createElement('video');
    this.video.autoplay = true;
    this.video.muted = true;
    this.video.playsInline = true;

    this.recognizer = null;
    this.stream = null;
    this.running = false;
    this._callbacks = [];
    this._loopHandle = null;
    this._lastTime = -1;
    this._startToken = 0;
  }

  onResults(cb) {
    this._callbacks.push(cb);
  }

  async _createRecognizer(delegate) {
    const base = import.meta.env.BASE_URL;
    const fileset = await FilesetResolver.forVisionTasks(`${base}mediapipe/wasm`);
    return GestureRecognizer.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `${base}mediapipe/gesture_recognizer.task`, delegate },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.5,
    });
  }

  /** Lanza la cámara y el reconocedor. Lanza el error original si falla (p. ej. NotAllowedError). */
  async start() {
    if (this.running) return;
    const token = ++this._startToken;

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: HANDS.video.width, height: HANDS.video.height, facingMode: 'user' },
      audio: false,
    });
    if (token !== this._startToken) { this._releaseStream(); return; }

    try {
      try {
        this.recognizer = await this._createRecognizer('GPU');
      } catch (err) {
        console.warn('GPU no disponible para MediaPipe, usando CPU', err);
        this.recognizer = await this._createRecognizer('CPU');
      }
      this.video.srcObject = this.stream;
      await this.video.play();
    } catch (err) {
      this.stop();
      throw err;
    }
    if (token !== this._startToken) { this.stop(); return; }

    this.running = true;
    this._lastTime = -1;
    this._scheduleNext();
  }

  _scheduleNext() {
    if (!this.running) return;
    const tick = () => this._tick();
    if ('requestVideoFrameCallback' in this.video) {
      this._loopHandle = { type: 'rvfc', id: this.video.requestVideoFrameCallback(tick) };
    } else {
      this._loopHandle = { type: 'raf', id: requestAnimationFrame(tick) };
    }
  }

  _tick() {
    if (!this.running) return;
    const video = this.video;
    if (video.readyState >= 2 && video.currentTime !== this._lastTime) {
      this._lastTime = video.currentTime;
      const timestamp = performance.now();
      const result = this.recognizer.recognizeForVideo(video, timestamp);
      const hands = result.landmarks.map((landmarks, k) => ({
        landmarks,
        gesture: result.gestures[k]?.[0]?.categoryName ?? 'None',
        score: result.gestures[k]?.[0]?.score ?? 0,
        handedness: result.handedness[k]?.[0]?.categoryName ?? '',
      }));
      for (const cb of this._callbacks) cb({ hands, timestamp });
    }
    this._scheduleNext();
  }

  _releaseStream() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }

  stop() {
    this._startToken++;
    this.running = false;
    if (this._loopHandle) {
      if (this._loopHandle.type === 'rvfc') this.video.cancelVideoFrameCallback(this._loopHandle.id);
      else cancelAnimationFrame(this._loopHandle.id);
      this._loopHandle = null;
    }
    this._releaseStream();
    this.video.srcObject = null;
    if (this.recognizer) {
      this.recognizer.close();
      this.recognizer = null;
    }
  }
}
