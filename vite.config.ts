import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';
import { OLDEST_CHROMIUM, OLDEST_ENGINE } from './tools/oldest-engine.js';
import legacyLoader from './tools/legacy-loader.js';
import { resolve } from 'node:path';

// Tizen web apps run the built bundle from a packaged origin (file://-like),
// so assets must be referenced relatively (base: '').
//
// The oldest TVs the app runs on (Tizen 4.0, 2018) carry Chromium 56, which
// runs no module script; those of 2019 (Chromium 63) run one but know no
// `import.meta`. plugin-legacy builds the app twice: today's module script,
// which an engine that knows `import.meta`, `import()` and async generators
// runs, and a classic script for the others, which Babel writes in the syntax
// Chromium 56 reads and core-js fills in with what that engine lacks of what
// the app uses (Promise.prototype.finally, String.prototype.padStart, ...).
// The module script gets nothing filled in, so today's engines pay nothing
// for the old ones; the engines of 2020 and 2021 (Chromium 69 and 76) run it
// too, so what the app uses has to be there from Chromium 64 on, or be
// checked for where it is used (AbortController, ResizeObserver,
// Intl.DisplayNames). The classic script is loaded only where the module
// script didn't run, from a file: address too (tools/legacy-loader.js).
export default defineConfig({
  base: '',
  plugins: [react(), legacy({ targets: [OLDEST_ENGINE] }), legacyLoader()],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    target: 'es2018',
    // The minifier writes the stylesheet for the oldest engine too
    // (postcss.config.js writes it in that engine's words).
    cssTarget: `chrome${OLDEST_CHROMIUM}`,
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
