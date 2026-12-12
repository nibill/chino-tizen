import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadWebapis } from './tv/tizen';
import { registerRemoteKeys } from './tv/keys';
import App from './App';
import './index.css';

declare global {
  interface Window {
    __chinoStarted?: boolean;
  }
}

// Boot order matters on Tizen: load the native Web Device API first (AVPlay
// lives there), then claim the extra remote keys, then mount React.
//
// The build gives today's engines a module script and older ones a classic
// one (vite.config.ts). From a file: address it loads the classic one too,
// also where the module one runs: the first to start is the app, the other
// starts nothing.
async function boot() {
  if (window.__chinoStarted) return;
  window.__chinoStarted = true;
  await loadWebapis();
  registerRemoteKeys();
  const root = document.getElementById('root');
  if (!root) throw new Error('#root missing');
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void boot();
