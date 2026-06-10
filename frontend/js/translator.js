/**
 * translator.js — Text → character array translation logic
 *
 * Phase 1: Letter-by-letter (finger spelling)
 * Phase 2 (future): Whole-word signs via API
 * Phase 3 (future): Full sentence translation
 */

/** ASL metadata for each letter */
export const ASL_META = {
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

/**
 * Translate a text string into an array of character tokens.
 * Non-letter, non-space characters are tagged as "unsupported".
 *
 * @param {string} text
 * @returns {{ char: string, type: 'letter'|'space'|'unsupported', modelPath: string|null, meta: object|null }[]}
 */
export function translateText(text) {
  if (typeof text !== 'string') return [];

  return text.toUpperCase().split('').map((char) => {
    if (/[A-Z]/.test(char)) {
      return {
        char,
        type:      'letter',
        modelPath: `/models/${char}.glb`,
        meta:      ASL_META[char] || null,
      };
    }
    if (char === ' ') {
      return { char: ' ', type: 'space', modelPath: null, meta: null };
    }
    return { char, type: 'unsupported', modelPath: null, meta: null };
  });
}

/**
 * Filter tokens to only the ones that have a model (type === 'letter').
 * Used to build the viewable sequence.
 *
 * @param {Array} tokens  result of translateText()
 * @returns {Array}
 */
export function getViewableTokens(tokens) {
  return tokens.filter((t) => t.type === 'letter');
}

/**
 * Validate the raw input string.
 * @param {string} text
 * @returns {{ valid: boolean, error: string|null }}
 */
export function validateInput(text) {
  if (!text || text.trim() === '') {
    return { valid: false, error: 'Please enter some text.' };
  }
  if (text.length > 100) {
    return { valid: false, error: 'Text is too long (max 100 characters).' };
  }
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length === 0) {
    return { valid: false, error: 'No supported letters found (A–Z only).' };
  }
  return { valid: true, error: null };
}
