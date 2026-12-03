// Kopiert die MediaPipe-WASM-Dateien nach public/mediapipe/wasm,
// damit sie lokal ausgeliefert werden (kein CDN-Request zur Laufzeit).
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const src = resolve('node_modules/@mediapipe/tasks-vision/wasm');
const ziel = resolve('public/mediapipe/wasm');
mkdirSync(ziel, { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  const z = resolve(ziel, f);
  if (!existsSync(z)) cpSync(resolve(src, f), z);
}
console.log('MediaPipe-WASM nach public/mediapipe/wasm kopiert.');
