// The TV's rail's focus (docs/chino, the frame, 2.5; change 2.C7), in the
// harness's frame (tests/harness/railFrame.tsx): a rail beside a made-up
// page of two rows of three cards, the second row's top in the rail's space
// between zap and more, so the rail lies above and below the page as well as
// left of it. After every key exactly one thing has the focus, and the rail
// is open if and only if that thing is in it (tests/fixtures/rail.ts). No
// screen of the app has the rail yet.
import { expect, test, type Page } from '@playwright/test';
import { serve } from '../fixtures/fakeServer';
import { oneFocus, railHold, railPress } from '../fixtures/rail';

interface Seen {
  opened: string[];
  pressed: Record<string, number>;
  backs: number;
}

async function frame(page: Page, query = ''): Promise<void> {
  await page.goto(`/harness/?frame=rail${query}`);
  await expect(page.locator('[data-rail-frame]')).toBeVisible();
  await expect.poll(() => oneFocus(page).catch(() => '')).not.toBe('');
}

const seen = (page: Page) => page.evaluate(() => (window as unknown as { railFrame: { seen: () => Seen } }).railFrame.seen());
const set = (page: Page, patch: Record<string, unknown>) =>
  page.evaluate((p) => (window as unknown as { railFrame: { set: (p: unknown) => void } }).railFrame.set(p), patch);
const last = (names: string[]) => names[names.length - 1];

test.beforeEach(async ({ context, page, baseURL }) => {
  await serve(context, page, baseURL!);
});

test('2.C7: arriving, the page has the focus and the rail is closed', async ({ page }) => {
  await frame(page);
  expect(await oneFocus(page)).toBe('row 0 card 0');
  expect((await page.locator('[data-focus-rail]').boundingBox())!.width).toBe(208);
});

test("2.C7: Left from the page's first column opens the rail onto the current item", async ({ page }) => {
  await frame(page);
  for (const item of ['search', 'home', 'movies', 'shows', 'watchlist', 'more', 'notifications', 'settings']) {
    await set(page, { current: item });
    expect(last(await railPress(page, 'left'))).toBe(item);
    expect((await page.locator('[data-focus-rail]').boundingBox())!.width).toBe(496);
    expect(last(await railPress(page, 'right'))).toBe('row 0 card 0');
  }
});

test('2.C7: with no item current, Left opens the rail onto home', async ({ page }) => {
  await frame(page, '&current=none');
  expect(await railPress(page, 'left')).toEqual(['home']);
});

test("2.C7: Up from the page's top row and Down from its last row stay on the page", async ({ page }) => {
  await frame(page);
  expect(await railPress(page, 'up', 'down', 'down')).toEqual(['row 0 card 0', 'row 1 card 0', 'row 1 card 0']);
  expect(await railPress(page, 'right', 'right', 'up', 'up')).toEqual(['row 1 card 1', 'row 1 card 2', 'row 0 card 2', 'row 0 card 2']);
});

test("2.C7: a held Left's repeats stop at the first column with the rail closed, and the next fresh Left opens it", async ({ page }) => {
  await frame(page);
  await railPress(page, 'right', 'right');
  expect(await railHold(page, 'left', 5)).toEqual(['row 0 card 1', 'row 0 card 0', 'row 0 card 0', 'row 0 card 0', 'row 0 card 0', 'row 0 card 0']);
  expect(await railPress(page, 'left')).toEqual(['movies']);
});

test('2.C7: in the open rail Up and Down move one row and stop at its ends, and Left stays', async ({ page }) => {
  await frame(page);
  await railPress(page, 'left');
  expect(await railPress(page, 'up', 'up', 'up', 'up', 'up')).toEqual(['home', 'search', 'Alex Urban', 'Alex Urban', 'Alex Urban']);
  expect(await railPress(page, 'left')).toEqual(['Alex Urban']);
  // A held Down of 12 repeats from the avatar: one row each, to settings.
  expect((await railHold(page, 'down', 12)).slice(0, 13)).toEqual([
    'search',
    'home',
    'movies',
    'shows',
    'watchlist',
    'zap',
    'more',
    'notifications',
    'settings',
    'settings',
    'settings',
    'settings',
    'settings',
  ]);
});

test('2.C7: Right closes the rail, back on the page item that had the focus', async ({ page }) => {
  await frame(page);
  expect(await railPress(page, 'down', 'left', 'up', 'right')).toEqual(['row 1 card 0', 'movies', 'home', 'row 1 card 0']);
});

test("2.C7: where that item is gone, Right goes to the screen's first focus, the item the screen names", async ({ page }) => {
  await frame(page);
  await railPress(page, 'down', 'left');
  // The row is read again and drawn anew while the rail is open.
  await page.evaluate(() => (window as unknown as { railFrame: { redraw: () => void } }).railFrame.redraw());
  expect(await oneFocus(page)).toBe('movies');
  expect(await railPress(page, 'right')).toEqual(['row 0 card 0']);

  // A screen whose first focus is another item.
  await frame(page, '&first=2');
  expect(await oneFocus(page)).toBe('row 0 card 2');
  expect(await railPress(page, 'down', 'left', 'left', 'left')).toEqual(['row 1 card 2', 'row 1 card 1', 'row 1 card 0', 'movies']);
  await page.evaluate(() => (window as unknown as { railFrame: { redraw: () => void } }).railFrame.redraw());
  expect(await railPress(page, 'right')).toEqual(['row 0 card 2']);
});

test("2.C7: Back closes the rail and does nothing else, and with the rail closed it is the screen's", async ({ page }) => {
  await frame(page);
  // From the second row: the item that had the focus, not the screen's first.
  expect(await railPress(page, 'down', 'left', 'back')).toEqual(['row 1 card 0', 'movies', 'row 1 card 0']);
  expect((await seen(page)).backs, "the screen's Back not done").toBe(0);
  await railPress(page, 'back');
  expect((await seen(page)).backs, "on the page Back is the screen's").toBe(1);
});

test('2.C7: after Right or Back closed the rail, its held repeats do nothing', async ({ page }) => {
  await frame(page);
  await railPress(page, 'left');
  expect(await railHold(page, 'right', 3)).toEqual(['row 0 card 0', 'row 0 card 0', 'row 0 card 0', 'row 0 card 0']);
  expect(await railPress(page, 'right')).toEqual(['row 0 card 1']);
  expect(await railPress(page, 'left', 'left')).toEqual(['row 0 card 0', 'movies']);
  expect(await railHold(page, 'back', 3)).toEqual(['row 0 card 0', 'row 0 card 0', 'row 0 card 0', 'row 0 card 0']);
  expect((await seen(page)).backs, 'a held Back closes the rail and nothing else').toBe(0);
});

test("2.C7: a held OK presses a rail item once; the number pad's Enter presses none", async ({ page }) => {
  await frame(page);
  expect(await railPress(page, 'left', 'down', 'down')).toEqual(['movies', 'shows', 'watchlist']);
  await railHold(page, 'ok', 5);
  expect((await seen(page)).opened).toEqual(['watchlist']);
  await railPress(page, 'numpad enter');
  expect((await seen(page)).opened).toEqual(['watchlist']);
  await railPress(page, 'up', 'up', 'up', 'up', 'up');
  expect(await oneFocus(page)).toBe('Alex Urban');
  await railHold(page, 'ok', 5);
  expect((await seen(page)).opened).toEqual(['watchlist', 'avatar']);
});

test('2.C7: OK on the current item puts the focus on the screen\'s first focus, and its repeats and release press nothing there', async ({ page }) => {
  await frame(page);
  expect(await railPress(page, 'down', 'left')).toEqual(['row 1 card 0', 'movies']);
  const after = await railHold(page, 'ok', 5);
  expect(after).toEqual(Array(6).fill('row 0 card 0'));
  expect((await seen(page)).opened).toEqual(['movies']);
  expect((await seen(page)).pressed, "the page's first card not pressed").toEqual({});
  // A fresh OK there is the card's.
  await railPress(page, 'ok');
  expect((await seen(page)).pressed).toEqual({ 'row 0 card 0': 1 });
});

test('2.C7: an item that goes while it has the focus hands it to the one below, else above, and the rail stays open', async ({ page }) => {
  await frame(page);
  await railPress(page, 'left', 'down', 'down', 'down', 'down');
  expect(await oneFocus(page)).toBe('more');
  await set(page, { more: false });
  expect(await oneFocus(page)).toBe('notifications');
  await set(page, { bell: false });
  expect(await oneFocus(page)).toBe('settings');
  // Settings is last: with more back above it, more going from there hands
  // the focus up.
  await set(page, { more: true });
  await railPress(page, 'up');
  await set(page, { more: false });
  expect(await oneFocus(page)).toBe('settings');
  expect((await page.locator('[data-focus-rail]').boundingBox())!.width).toBe(496);
});

test('2.C7: a screen with nothing to focus yet holds the focus on the rail, which opens, and the page takes it when drawn', async ({ page }) => {
  await frame(page, '&loaded=0');
  expect(await oneFocus(page)).toBe('movies');
  await set(page, { loaded: true });
  expect(await oneFocus(page)).toBe('row 0 card 0');
});

test('2.C7: while the page has nothing to take the focus, Right leaves the rail open', async ({ page }) => {
  await frame(page, '&loaded=0');
  expect(await railPress(page, 'right')).toEqual(['movies']);
  expect(await railHold(page, 'right', 3)).toEqual(Array(4).fill('movies'));
});

test('2.C7: a loading home with nothing behind it: Back in the rail leaves neither the rail nor the app', async ({ page }) => {
  await frame(page, '&loaded=0&current=home&behind=0');
  expect(await oneFocus(page)).toBe('home');
  expect(await railPress(page, 'back')).toEqual(['home']);
  expect(await railHold(page, 'back', 3)).toEqual(Array(4).fill('home'));
  expect((await seen(page)).backs, "the screen's Back, which would leave the app, not done").toBe(0);
});

test("2.C7: a loading screen with one behind it: Back in the rail is the screen's Back, once", async ({ page }) => {
  await frame(page, '&loaded=0');
  expect(await oneFocus(page)).toBe('movies');
  await railHold(page, 'back', 3);
  expect((await seen(page)).backs, "the screen's Back, once").toBe(1);
  // Drawn, the page takes the focus; opened again, Back only closes the rail.
  await set(page, { loaded: true });
  expect(await oneFocus(page)).toBe('row 0 card 0');
  expect(await railPress(page, 'down', 'left', 'back')).toEqual(['row 1 card 0', 'movies', 'row 1 card 0']);
  expect((await seen(page)).backs, 'Back only closed the rail').toBe(1);
});

test('2.C7: a focus the person moved in the rail while the page loads stays there', async ({ page }) => {
  await frame(page, '&loaded=0');
  expect(await railPress(page, 'down')).toEqual(['shows']);
  await set(page, { loaded: true });
  expect(await oneFocus(page)).toBe('shows');
  // Right closes it, onto the screen's first focus.
  expect(await railPress(page, 'right')).toEqual(['row 0 card 0']);
});

test('2.C7: something has the focus at every moment: in the same step as the key, the rail opens and closes, and an item that goes hands its focus on', async ({ page }) => {
  await frame(page);
  const steps = await page.evaluate(() => {
    const key = (type: string, keyCode: number) => {
      const e = new KeyboardEvent(type, { bubbles: true, cancelable: true });
      Object.defineProperty(e, 'keyCode', { get: () => keyCode });
      window.dispatchEvent(e);
    };
    const now = () => {
      const all = document.querySelectorAll('[data-focused="true"]');
      const rail = document.querySelector('[data-focus-rail]')!;
      return `${all.length} ${all[0] ? all[0].getAttribute('aria-label') : '-'} ${rail.getAttribute('data-rail-open') === 'true' ? 'open' : 'closed'}`;
    };
    const out: string[] = [];
    key('keydown', 37);
    out.push(now());
    key('keyup', 37);
    key('keydown', 39);
    out.push(now());
    key('keyup', 39);
    key('keydown', 37);
    key('keyup', 37);
    for (let i = 0; i < 5; i++) {
      key('keydown', 40);
      key('keyup', 40);
    }
    out.push(now());
    (window as unknown as { railFrame: { set: (p: unknown) => void } }).railFrame.set({ bell: false });
    out.push(now());
    return out;
  });
  expect(steps).toEqual(['1 movies open', '1 row 0 card 0 closed', '1 notifications open', '1 settings open']);
});
