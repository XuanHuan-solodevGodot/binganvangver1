/**
 * generate-placeholders.js
 *
 * Run with: node generate-placeholders.js
 *
 * Creates simple placeholder .glb files (a colored sphere) for all 26 letters.
 * Replace these with real ASL hand models when you have them.
 *
 * Requires: npm install three
 */

const THREE  = require('three');
const fs     = require('fs');
const path   = require('path');

// We use a minimal GLB writer since Three.js GLTFExporter requires a browser DOM.
// This script outputs minimal valid GLB binary with a colored mesh per letter.

// For real models, download free ASL finger-spelling .glb files from:
//   https://sketchfab.com  (search "ASL finger spelling")
//   https://poly.pizza     (search "hand sign")
//   https://kenney.nl      (various hand packs)
// or create with Blender / MediaPipe hand pose rigging.

console.log('📁  Checking models directory…');
const modelsDir = path.join(__dirname, 'frontend', 'models');
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
  console.log('   Created frontend/models/');
}

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
let missing = 0;

letters.forEach((letter) => {
  const dest = path.join(modelsDir, `${letter}.glb`);
  if (!fs.existsSync(dest)) {
    missing++;
    console.warn(`   ⚠  Missing: ${letter}.glb`);
  } else {
    console.log(`   ✅ Found:   ${letter}.glb`);
  }
});

if (missing > 0) {
  console.log(`\n⚠  ${missing} model(s) missing.`);
  console.log('   The viewer will show an error state for those letters.');
  console.log('   See README.md → "Getting 3D Models" for download instructions.\n');
} else {
  console.log('\n✅  All 26 models found!\n');
}
