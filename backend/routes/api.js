/**
 * routes/api.js — REST API endpoints
 *
 * GET  /api/translate?text=HELLO   → returns array of characters + metadata
 * GET  /api/letters                → returns all supported letters with descriptions
 * GET  /api/health                 → server health check
 *
 * Designed for extensibility:
 *   Phase 2 — add POST /api/translate/word   (word-level signs)
 *   Phase 3 — add POST /api/translate/sentence
 *   Phase 4 — add AI endpoints via /api/ai/*
 */

const express = require('express');
const router  = express.Router();
const path    = require('path');
const fs      = require('fs');

// ─── ASL Letter Descriptions ──────────────────────────────────────────────────
const ASL_DESCRIPTIONS = {
  A: { description: 'Closed fist with thumb resting on the side of the index finger.', hint: 'Think of the letter A — tall and pointed at the top.' },
  B: { description: 'Four fingers held straight up, thumb tucked across the palm.', hint: 'Flat hand like a book page.' },
  C: { description: 'Curved hand forming a C shape, as if holding a cup.', hint: 'Mirror the shape of the letter C.' },
  D: { description: 'Index finger points up, other fingers curve to meet the thumb.', hint: 'D-shape made by index and thumb.' },
  E: { description: 'All fingers bent down, thumb tucked under.', hint: 'Curled fingers, like a claw.' },
  F: { description: 'Index finger and thumb touch to form a circle; other fingers spread up.', hint: 'OK-like sign with spread fingers.' },
  G: { description: 'Index finger and thumb point horizontally to the side.', hint: 'Like pointing a gun sideways.' },
  H: { description: 'Index and middle finger extended together, pointing sideways.', hint: 'Two fingers flat together.' },
  I: { description: 'Pinky finger extended, other fingers in a fist.', hint: 'Just the little finger up.' },
  J: { description: 'Pinky extended and traced in a J motion (drawn letter).', hint: 'Draw a J with your pinky.' },
  K: { description: 'Index and middle finger V-shape with thumb between them.', hint: 'V with thumb in the middle.' },
  L: { description: 'Index finger points up, thumb extends out forming an L.', hint: 'Classic L shape.' },
  M: { description: 'Three fingers folded over the tucked thumb.', hint: 'Three fingers cover thumb.' },
  N: { description: 'Two fingers (index and middle) folded over thumb.', hint: 'Two fingers cover thumb.' },
  O: { description: 'All fingers and thumb curve together to form an O shape.', hint: 'Pinch fingers into circle.' },
  P: { description: 'Like K but hand is pointed downward.', hint: 'K shape facing down.' },
  Q: { description: 'Like G but hand is pointed downward.', hint: 'G shape facing down.' },
  R: { description: 'Index and middle fingers crossed.', hint: 'Crossed fingers for luck.' },
  S: { description: 'Closed fist with thumb across the front of the fingers.', hint: 'Fist with thumb in front.' },
  T: { description: 'Thumb is tucked between index and middle fingers.', hint: 'Thumb sandwiched between fingers.' },
  U: { description: 'Index and middle fingers extended together pointing up.', hint: 'Two fingers pointing up — like a U shape.' },
  V: { description: 'Index and middle fingers extended in a V (peace sign).', hint: 'Peace sign!' },
  W: { description: 'Index, middle and ring fingers extended spread apart.', hint: 'Three spread fingers for W.' },
  X: { description: 'Index finger bent into a hook shape.', hint: 'Crooked index finger like a hook.' },
  Y: { description: 'Thumb and pinky extended, middle fingers curled.', hint: 'Shaka / hang-loose sign.' },
  Z: { description: 'Index finger draws a Z in the air.', hint: 'Trace the letter Z in the air.' },
};

// ─── Health Check ─────────────────────────────────────────────────────────────
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Translate Text → Characters ──────────────────────────────────────────────
router.get('/translate', (req, res) => {
  const { text } = req.query;

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Query parameter "text" is required.' });
  }

  if (text.length > 200) {
    return res.status(400).json({ error: 'Text is too long (max 200 characters).' });
  }

  // Extract only A-Z letters (and spaces)
  const cleaned = text.toUpperCase();
  const characters = cleaned.split('').map((char, index) => {
    const isLetter = /[A-Z]/.test(char);
    const isSpace  = char === ' ';
    return {
      index,
      char,
      type:        isLetter ? 'letter' : isSpace ? 'space' : 'unsupported',
      modelFile:   isLetter ? `${char}.glb` : null,
      modelPath:   isLetter ? `/models/${char}.glb` : null,
      description: isLetter ? ASL_DESCRIPTIONS[char]?.description : null,
      hint:        isLetter ? ASL_DESCRIPTIONS[char]?.hint : null,
    };
  });

  res.json({
    original:   text,
    cleaned,
    total:      characters.length,
    characters,
  });
});

// ─── All Supported Letters ─────────────────────────────────────────────────────
router.get('/letters', (req, res) => {
  const letters = Object.entries(ASL_DESCRIPTIONS).map(([letter, info]) => ({
    letter,
    modelPath:   `/models/${letter}.glb`,
    description: info.description,
    hint:        info.hint,
  }));
  res.json({ total: letters.length, letters });
});

// ─── Phase 2 Placeholder — Word-level Signs ───────────────────────────────────
// POST /api/translate/word  { word: "HELLO" }
// Will return a single animation file path for the whole word.
router.post('/translate/word', (req, res) => {
  res.status(501).json({
    message: 'Word-level translation is planned for Phase 2. Not yet implemented.',
  });
});

// ─── Phase 3 Placeholder — Sentence Translation ───────────────────────────────
router.post('/translate/sentence', (req, res) => {
  res.status(501).json({
    message: 'Sentence translation is planned for Phase 3. Not yet implemented.',
  });
});

module.exports = router;
