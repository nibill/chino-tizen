import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import oldEngines from './tools/postcss-old-engines.js';
import { OLDEST_ENGINE } from './tools/oldest-engine.js';

// Tailwind's stylesheet, with the prefixes the TVs' older engines need, in the
// words the oldest of them reads (tools/postcss-old-engines.js).
export default {
  plugins: [tailwindcss(), autoprefixer({ overrideBrowserslist: [OLDEST_ENGINE] }), oldEngines()],
};
