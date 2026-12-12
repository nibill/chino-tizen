import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';
import { OLDEST_ENGINE } from './tools/oldest-engine.js';
import { resolve } from 'node:path';

// Tizen web apps run the built bundle from a packaged origin (file://-like),
// so assets must be referenced relatively (base: '').
//
// The oldest TVs the app runs on (Tizen 4.0, 2018) carry Chromium 56, which
// runs no module script; those of 2019 (Chromium 63) run one but know no
// `import.meta`. So the app is one classic script for every TV, made by
// plugin-legacy alone (no module build beside it): Babel writes it in the
// syntax Chromium 56 reads, and core-js fills in what that engine lacks of
// what the app uses (Promise.prototype.finally, String.prototype.padStart,
// queueMicrotask, ...). What core-js doesn't fill in (AbortController,
// ResizeObserver) the app has to check for where it uses it.
export default defineConfig({
  base: '',
  plugins: [react(), legacy({ targets: [OLDEST_ENGINE], renderModernChunks: false })],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    target: 'es2018',
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
