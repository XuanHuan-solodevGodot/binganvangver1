/**
 * app.js — Main application entry point
 *
 * Orchestrates:
 *   - ThemeManager
 *   - SignViewer (Three.js)
 *   - NavigationController
 *   - AutoPlay
 *   - Alphabet view
 *   - DOM updates (progress, letter info, states)
 */

import { ThemeManager }         from './theme.js';
import { SignViewer }            from './viewer.js';
import { NavigationController }  from './controls.js';
import { AutoPlay }              from './autoplay.js';
import { translateText, getViewableTokens, validateInput, ASL_META } from './translator.js';

// ─── DOM references ────────────────────────────────────────────────────────
const DOM = {
  textInput:       document.getElementById('textInput'),
  translateBtn:    document.getElementById('translateBtn'),
  clearBtn:        document.getElementById('clearBtn'),
  charCount:       document.getElementById('charCount'),
  inputError:      document.getElementById('inputError'),
  progressSection: document.getElementById('progressSection'),
  progressLabel:   document.getElementById('progressLabel'),
  currentCharBadge:document.getElementById('currentCharBadge'),
  charStrip:       document.getElementById('charStrip'),
  viewerLoading:   document.getElementById('viewerLoading'),
  viewerEmpty:     document.getElementById('viewerEmpty'),
  viewerError:     document.getElementById('viewerError'),
  errorTitle:      document.getElementById('errorTitle'),
  errorSub:        document.getElementById('errorSub'),
  letterInfo:      document.getElementById('letterInfo'),
  letterBig:       document.getElementById('letterBig'),
  letterName:      document.getElementById('letterName'),
  letterDesc:      document.getElementById('letterDesc'),
  letterHint:      document.getElementById('letterHint'),
  controlPanel:    document.getElementById('controlPanel'),
  prevBtn:         document.getElementById('prevBtn'),
  nextBtn:         document.getElementById('nextBtn'),
  playBtn:         document.getElementById('playBtn'),
  speedSlider:     document.getElementById('speedSlider'),
  speedLabel:      document.getElementById('speedLabel'),
  resetCameraBtn:  document.getElementById('resetCameraBtn'),
  toggleRotateBtn: document.getElementById('toggleRotateBtn'),
  alphabetGrid:    document.getElementById('alphabetGrid'),
  viewTranslator:  document.getElementById('viewTranslator'),
  viewAlphabet:    document.getElementById('viewAlphabet'),
};

// ─── State ─────────────────────────────────────────────────────────────────
let viewableTokens = [];
let isLoading      = false;

// ─── Initialise sub-modules ────────────────────────────────────────────────

const theme = new ThemeManager('themeToggle');

const viewer = new SignViewer('threeCanvas', {
  onLoadStart: () => {
    isLoading = true;
    showState('loading');
  },
  onLoadEnd: () => {
    isLoading = false;
    showState('model');
  },
  onError: (err, url) => {
    isLoading = false;
    showState('error');
    DOM.errorTitle.textContent = 'Model not available';
    DOM.errorSub.textContent   = `Could not load: ${url.split('/').pop()}. Add the .glb file to /frontend/models/`;
    console.warn('[App] Model error:', err);
  },
  onProgress: (pct) => {
    DOM.viewerLoading.querySelector('.loading-text').textContent = `Loading… ${pct}%`;
  },
});

const nav = new NavigationController({
  onChange:      onCharacterChange,
  prevId:        'prevBtn',
  nextId:        'nextBtn',
  swipeTargetId: 'viewerContainer',
});

const autoPlay = new AutoPlay({
  interval: 1500,
  onStep:   () => {
    const nextIdx = nav.next(/* loop = */ false);
    // Stop if we've reached the end
    if (nav.isLast) {
      autoPlay.stop();
      updatePlayButton(false);
      nav.setEnabled(true);
    }
  },
  onStart: () => {
    updatePlayButton(true);
    nav.setEnabled(false);
  },
  onStop: () => {
    updatePlayButton(false);
    nav.setEnabled(true);
  },
});

// ─── Event Listeners ────────────────────────────────────────────────────────

DOM.textInput.addEventListener('input', () => {
  const len = DOM.textInput.value.length;
  DOM.charCount.textContent = `${len} / 100`;
  clearError();
});

DOM.textInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleTranslate();
});

DOM.translateBtn.addEventListener('click', handleTranslate);

DOM.clearBtn.addEventListener('click', () => {
  DOM.textInput.value = '';
  DOM.charCount.textContent = '0 / 100';
  clearError();
  resetState();
});

DOM.playBtn.addEventListener('click', () => {
  if (viewableTokens.length === 0) return;
  // If at the end, restart from beginning
  if (nav.isLast && !autoPlay.isPlaying) {
    nav.goTo(0);
  }
  autoPlay.toggle();
});

DOM.speedSlider.addEventListener('input', () => {
  const ms = parseInt(DOM.speedSlider.value, 10);
  DOM.speedLabel.textContent = `${(ms / 1000).toFixed(1)}s`;
  autoPlay.setInterval(ms);
});

DOM.resetCameraBtn.addEventListener('click', () => {
  viewer.resetCamera();
});

DOM.toggleRotateBtn.addEventListener('click', () => {
  const active = viewer.toggleAutoRotate();
  DOM.toggleRotateBtn.classList.toggle('active', active);
});

// ── View navigation ───────────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.view;
    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === target);
      b.setAttribute('aria-pressed', b.dataset.view === target);
    });
    if (target === 'translator') {
      DOM.viewTranslator.hidden = false;
      DOM.viewTranslator.classList.add('active');
      DOM.viewAlphabet.hidden   = true;
      DOM.viewAlphabet.classList.remove('active');
    } else {
      DOM.viewAlphabet.hidden   = false;
      DOM.viewAlphabet.classList.add('active');
      DOM.viewTranslator.hidden = true;
      DOM.viewTranslator.classList.remove('active');
    }
  });
});

// ─── Core Handlers ──────────────────────────────────────────────────────────

function handleTranslate() {
  const raw = DOM.textInput.value;
  const { valid, error } = validateInput(raw);

  if (!valid) {
    showError(error);
    return;
  }

  clearError();
  autoPlay.stop();

  const tokens = translateText(raw);
  viewableTokens = getViewableTokens(tokens);

  if (viewableTokens.length === 0) {
    showError('No recognisable letters found.');
    return;
  }

  // Build the character strip (all tokens including spaces/unsupported)
  buildCharStrip(tokens, viewableTokens);

  // Show progress bar and control panel
  DOM.progressSection.hidden = false;
  DOM.controlPanel.hidden    = false;
  DOM.letterInfo.hidden      = false;

  // Load sequence starting at 0
  nav.load(viewableTokens);
}

function onCharacterChange(index, token) {
  if (!token) return;

  // Update progress label
  DOM.progressLabel.textContent   = `Character ${index + 1} of ${viewableTokens.length}`;
  DOM.currentCharBadge.textContent = token.char;

  // Highlight active chip in the strip
  document.querySelectorAll('.char-chip').forEach((chip) => {
    const isActive = chip.dataset.viewIndex === String(index);
    chip.classList.toggle('char-chip--active', isActive);
    if (isActive) {
      chip.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    }
  });

  // Update letter info card
  DOM.letterBig.textContent  = token.char;
  DOM.letterName.textContent = `Letter ${token.char}`;
  DOM.letterDesc.textContent = token.meta?.description || 'No description available.';
  DOM.letterHint.textContent = token.meta?.hint || '';

  // Load the 3D model
  viewer.loadModel(token.modelPath);
}

// ─── Build char strip ────────────────────────────────────────────────────────
function buildCharStrip(allTokens, viewable) {
  DOM.charStrip.innerHTML = '';

  // Track which viewable index each token corresponds to
  let vIdx = 0;
  allTokens.forEach((token) => {
    const chip = document.createElement('button');
    chip.setAttribute('role', 'listitem');
    chip.classList.add('char-chip');

    if (token.type === 'space') {
      chip.classList.add('char-chip--space');
      chip.textContent = '·';
      chip.disabled    = true;
      chip.setAttribute('aria-label', 'space');
    } else if (token.type === 'unsupported') {
      chip.classList.add('char-chip--space');
      chip.textContent = token.char;
      chip.disabled    = true;
      chip.setAttribute('aria-label', `unsupported character ${token.char}`);
    } else {
      const myViewIdx = vIdx++;
      chip.textContent       = token.char;
      chip.dataset.viewIndex = myViewIdx;
      chip.setAttribute('aria-label', `letter ${token.char}`);
      chip.addEventListener('click', () => {
        autoPlay.stop();
        nav.goTo(myViewIdx);
      });
    }

    DOM.charStrip.appendChild(chip);
  });
}

// ─── State helpers ────────────────────────────────────────────────────────────

/** Show one of: 'loading' | 'model' | 'error' | 'empty' */
function showState(state) {
  DOM.viewerLoading.classList.toggle('hidden', state !== 'loading');
  DOM.viewerEmpty.classList.toggle('hidden',   state !== 'empty');
  DOM.viewerError.hidden = state !== 'error';
}

function resetState() {
  viewableTokens = [];
  autoPlay.stop();
  viewer.clear();
  DOM.progressSection.hidden = true;
  DOM.controlPanel.hidden    = true;
  DOM.letterInfo.hidden      = true;
  showState('empty');
  DOM.viewerLoading.classList.remove('hidden');
  // Actually show empty
  DOM.viewerLoading.classList.add('hidden');
  DOM.viewerEmpty.classList.remove('hidden');
}

function showError(msg) {
  DOM.inputError.textContent = msg;
}
function clearError() {
  DOM.inputError.textContent = '';
}

function updatePlayButton(playing) {
  DOM.playBtn.innerHTML      = playing ? '<span class="play-icon">⏸</span>' : '<span class="play-icon">▶</span>';
  DOM.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  DOM.playBtn.classList.toggle('playing', playing);
}

// ─── Alphabet View ────────────────────────────────────────────────────────────
function buildAlphabetGrid() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  DOM.alphabetGrid.innerHTML = '';

  letters.forEach((letter) => {
    const card  = document.createElement('button');
    card.className = 'alpha-card';
    card.setAttribute('role', 'listitem');
    card.setAttribute('aria-label', `Letter ${letter}`);
    card.innerHTML = `
      <span class="alpha-card-letter">${letter}</span>
      <span class="alpha-card-label">ASL</span>
    `;
    card.addEventListener('click', () => {
      // Switch to translator view and load this letter
      document.querySelector('[data-view="translator"]').click();
      DOM.textInput.value = letter;
      DOM.charCount.textContent = `1 / 100`;
      handleTranslate();
    });
    DOM.alphabetGrid.appendChild(card);
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
(function init() {
  buildAlphabetGrid();
  showState('empty');
  // Make empty state visible from start (not the loading state)
  DOM.viewerLoading.classList.add('hidden');
  DOM.viewerEmpty.classList.remove('hidden');
})();
