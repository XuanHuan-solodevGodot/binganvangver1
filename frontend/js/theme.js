/**
 * theme.js — Dark / light mode manager
 * Persists preference in localStorage.
 */

const STORAGE_KEY  = 'slt3d-theme';
const DARK_VALUE   = 'dark';
const LIGHT_VALUE  = 'light';

export class ThemeManager {
  constructor(toggleButtonId) {
    this.btn = document.getElementById(toggleButtonId);
    this._load();
    this.btn?.addEventListener('click', () => this.toggle());
  }

  /** Read saved preference or default to dark */
  _load() {
    const saved = localStorage.getItem(STORAGE_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? DARK_VALUE : LIGHT_VALUE);
    this._apply(theme);
  }

  _apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this._current = theme;
    localStorage.setItem(STORAGE_KEY, theme);
  }

  toggle() {
    this._apply(this._current === DARK_VALUE ? LIGHT_VALUE : DARK_VALUE);
  }

  get current() { return this._current; }
}
