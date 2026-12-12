// The oldest browser engine the app runs on: Chromium 56, which Samsung's TVs
// of 2018 carry (Tizen 4.0, the oldest the README and config.xml name). The
// build writes its script (vite.config.ts) and its stylesheet
// (postcss.config.js) for it; tests/old-engine runs the built app in it.
export const OLDEST_CHROMIUM = 56;

/** The same, as a browserslist query. */
export const OLDEST_ENGINE = `chrome >= ${OLDEST_CHROMIUM}`;
