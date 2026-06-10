/**
 * autoplay.js — Auto-play controller
 *
 * Automatically advances through characters at a configurable interval.
 * Emits onStep callback each tick.
 * Supports play / pause / stop / resume.
 */

export class AutoPlay {
  /**
   * @param {object} options
   * @param {Function} options.onStep      — called each tick with no arguments; caller handles next()
   * @param {Function} options.onStart     — called when playback starts
   * @param {Function} options.onStop      — called when playback stops
   * @param {number}   options.interval    — milliseconds between steps (default 1500)
   */
  constructor({ onStep, onStart, onStop, interval = 1500 }) {
    this.onStep    = onStep;
    this.onStart   = onStart;
    this.onStop    = onStop;
    this.interval  = interval;
    this._timer    = null;
    this._playing  = false;
  }

  get isPlaying() { return this._playing; }

  /** Start auto-play from current position */
  play() {
    if (this._playing) return;
    this._playing = true;
    this.onStart?.();
    this._schedule();
  }

  /** Pause (preserves position) */
  pause() {
    if (!this._playing) return;
    this._playing = false;
    clearTimeout(this._timer);
    this._timer  = null;
    this.onStop?.();
  }

  /** Toggle play / pause */
  toggle() {
    if (this._playing) {
      this.pause();
    } else {
      this.play();
    }
  }

  /** Stop and reset */
  stop() {
    this.pause();
  }

  /** Change interval on-the-fly */
  setInterval(ms) {
    this.interval = ms;
    // Re-schedule if currently playing
    if (this._playing) {
      clearTimeout(this._timer);
      this._schedule();
    }
  }

  // ── Private ────────────────────────────────────────────────────────────────

  _schedule() {
    this._timer = setTimeout(() => {
      if (!this._playing) return;
      this.onStep();
      if (this._playing) this._schedule(); // re-arm
    }, this.interval);
  }
}
