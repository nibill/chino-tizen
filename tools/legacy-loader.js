// Where the classic script is loaded (vite.config.ts): only where the module
// script didn't run.
//
// plugin-legacy writes into index.html a module script that marks the engine
// modern, and one after it that loads the classic script where that mark is
// missing. It never marks a page opened from a file: address, so there every
// engine loaded both scripts, a TV of today too: a packaged TV app may well be
// opened from one. Module scripts run one after the other in the page's
// order, so by the time the loader runs, the module script has started the
// app (src/main.tsx sets window.__chinoStarted at once) or it hasn't run: the
// loader asks that instead, and the marking script goes. An engine that runs
// no module script at all (Chromium 56) takes the classic one by its
// `nomodule`, as before.

const MARK =
  '<script type="module">import.meta.url;import("_").catch(()=>1);(async function*(){})().next();if(location.protocol!="file:"){window.__vite_is_modern_browser=true}</script>';
const ASK = 'if(window.__vite_is_modern_browser)return;';
const STARTED = 'if(window.__chinoStarted)return;';

/** index.html with the loader asking whether the app started. Throws where
 *  plugin-legacy wrote it otherwise, so that a new version can't go
 *  unnoticed. */
export function loadClassicOnlyWhereModuleDidNotRun(html) {
  const marks = html.split(MARK).length - 1;
  const asks = html.split(ASK).length - 1;
  if (marks !== 1 || asks !== 1) {
    throw new Error(`legacy-loader: plugin-legacy's scripts are not as expected (${marks} marking, ${asks} asking)`);
  }
  return html.replace(MARK, '').replace(ASK, STARTED);
}

/** The Vite plugin: on index.html as the build writes it, once
 *  plugin-legacy's scripts are in it. */
export default function legacyLoader() {
  // The build writes its outputs one by one (the module script's, the
  // classic script's); one holds index.html.
  let pages = 0;
  return {
    name: 'chino:legacy-loader',
    apply: 'build',
    enforce: 'post',
    buildStart() {
      pages = 0;
    },
    generateBundle(_options, bundle) {
      const page = bundle['index.html'];
      if (!page || page.type !== 'asset') return;
      page.source = loadClassicOnlyWhereModuleDidNotRun(String(page.source));
      pages++;
    },
    closeBundle() {
      if (pages !== 1) throw new Error(`legacy-loader: index.html was rewritten ${pages} times, not once`);
    },
  };
}
