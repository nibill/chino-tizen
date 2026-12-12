// The build's two scripts (vite.config.ts): a module script for today's
// engines and a classic one for older ones. From a file: address the build
// loads the classic one as well, also where the module one already runs;
// the app starts once all the same.
import { expect, test } from '@playwright/test';
import { serve } from '../fixtures/fakeServer';
import { expectFocused, press } from '../fixtures/remote';

test('today\'s engine runs the module script, and the classic one loaded after it starts nothing', async ({ context, page, baseURL }) => {
  const scripts: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname);
  });
  const seen = await serve(context, page, baseURL!);
  await page.goto('/');
  await expect(page.locator('nav [aria-label="Settings"]')).toBeVisible();
  expect(scripts.filter((s) => s.includes('-legacy')), 'no classic script on a current engine').toEqual([]);

  // What the build does from a file: address: the classic script, after.
  await page.evaluate(
    () =>
      new Promise<void>((done, fail) => {
        const polyfill = document.getElementById('vite-legacy-polyfill') as HTMLScriptElement;
        const entry = document.getElementById('vite-legacy-entry') as HTMLScriptElement;
        const s = document.createElement('script');
        s.src = polyfill.src;
        s.onload = () => {
          const system = (window as unknown as { System: { import: (src: string) => Promise<unknown> } }).System;
          system.import(entry.getAttribute('data-src')!).then(() => done(), fail);
        };
        s.onerror = () => fail(new Error('the classic script did not load'));
        document.body.appendChild(s);
      }),
  );
  expect(scripts.some((s) => s.includes('index-legacy')), 'the classic script ran').toBe(true);

  // One app: one rail, one key moves the focus one step, and what the app
  // asks the server when it starts it asked once (a second app would ask it
  // all again, while the keys are pressed).
  await expect(page.locator('nav')).toHaveCount(1);
  await press(page, 'left', 'down');
  await expectFocused(page, 'Home');
  await press(page, 'down');
  await expectFocused(page, 'Movies');
  const paths = seen.map((r) => r.path);
  expect(paths, 'the start\'s requests').toContain('/api/v1/me/continue-watching');
  expect(paths.filter((p, i) => paths.indexOf(p) !== i), 'asked twice').toEqual([]);
});
