/**
 * controls.js — Navigation controls (prev/next buttons + touch swipe)
 *
 * Manages the current index within a sequence of characters.
 * Emits an onChange callback whenever the index changes.
 */

export class NavigationController {
  /**
   * @param {object} options
   * @param {Function} options.onChange  — called with (index, token)
   * @param {string}   options.prevId    — id of the "previous" button
   * @param {string}   options.nextId    — id of the "next" button
   * @param {string}   options.swipeTargetId — id of element to listen for swipe
   */
  constructor({ onChange, prevId, nextId, swipeTargetId }) {
    this.onChange   = onChange;
    this._index     = 0;
    this._tokens    = [];

    this.prevBtn    = document.getElementById(prevId);
    this.nextBtn    = document.getElementById(nextId);
    this.swipeEl    = document.getElementById(swipeTargetId);

    this._touchStartX = 0;
    this._touchStartY = 0;

    this._bindButtons();
    this._bindSwipe();
    this._bindKeyboard();
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  /** Load a new sequence of tokens and reset to index 0. */
  load(tokens) {
    this._tokens = tokens;
    this._index  = 0;
    this._notify();
    this._updateButtons();
  }

  /** Jump to a specific index */
  goTo(index) {
    if (index < 0 || index >= this._tokens.length) return;
    this._index = index;
    this._notify();
    this._updateButtons();
  }

  /** Go to the next character; wraps if loop is true */
  next(loop = false) {
    if (this._index < this._tokens.length - 1) {
      this._index++;
      this._notify();
      this._updateButtons();
    } else if (loop) {
      this._index = 0;
      this._notify();
      this._updateButtons();
    }
    return this._index;
  }

  /** Go to the previous character */
  prev() {
    if (this._index > 0) {
      this._index--;
      this._notify();
      this._updateButtons();
    }
    return this._index;
  }

  get index()  { return this._index; }
  get length() { return this._tokens.length; }
  get current(){ return this._tokens[this._index] || null; }
  get isFirst(){ return this._index === 0; }
  get isLast() { return this._index === this._tokens.length - 1; }

  /** Enable / disable navigation buttons (e.g. during autoplay) */
  setEnabled(enabled) {
    this.prevBtn.disabled = !enabled || this.isFirst;
    this.nextBtn.disabled = !enabled || this.isLast;
  }

  // ── Private ────────────────────────────────────────────────────────────────

  _notify() {
    this.onChange(this._index, this.current);
  }

  _updateButtons() {
    if (!this.prevBtn || !this.nextBtn) return;
    this.prevBtn.disabled = this._index === 0;
    this.nextBtn.disabled = this._index >= this._tokens.length - 1;
  }

  _bindButtons() {
    this.prevBtn?.addEventListener('click', () => this.prev());
    this.nextBtn?.addEventListener('click', () => this.next());
  }

  _bindSwipe() {
    if (!this.swipeEl) return;

    this.swipeEl.addEventListener('touchstart', (e) => {
      this._touchStartX = e.touches[0].clientX;
      this._touchStartY = e.touches[0].clientY;
    }, { passive: true });

    this.swipeEl.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - this._touchStartX;
      const dy = e.changedTouches[0].clientY - this._touchStartY;

      // Only register as a horizontal swipe if it's more horizontal than vertical
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;

      if (dx < 0) {
        this.next(); // swipe left → next
      } else {
        this.prev(); // swipe right → previous
      }
    }, { passive: true });
  }

  _bindKeyboard() {
    document.addEventListener('keydown', (e) => {
      // Only respond when not typing in an input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (this._tokens.length === 0) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        this.next();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.prev();
      }
    });
  }
}
