// The TV's rail under the remote (change 2.C7): the keys as a TV sends them,
// and after each of them the rule underneath the rail - exactly one thing has
// the focus, and the rail is open if and only if that thing is in it - as a
// person sees it: the rail's panel wide (more than 300 px) or narrow.
import { expect, type Page } from '@playwright/test';
import { still, type RemoteKey } from './remote';

const KEYS: Record<RemoteKey, string> = {
  left: 'ArrowLeft',
  up: 'ArrowUp',
  right: 'ArrowRight',
  down: 'ArrowDown',
  ok: 'Enter',
};

/** The keys the rail is tried with: the remote's, the remote's BACK, and a
 *  keyboard's number pad Enter. */
export type RailTry = RemoteKey | 'back' | 'numpad enter';

/** What has the focus, by its name, once nothing moves: exactly one thing,
 *  and the rail is open exactly while it is in the rail. */
export async function oneFocus(page: Page): Promise<string> {
  await still(page);
  const at = await page.evaluate(() => {
    const all = document.querySelectorAll('[data-focused="true"]');
    const el = all[0];
    const rail = document.querySelector('[data-focus-rail]');
    return {
      count: all.length,
      name: el ? (el.getAttribute('aria-label') ?? '') : '',
      inRail: !!el && !!el.closest('[data-focus-rail]'),
      wide: !!rail && rail.getBoundingClientRect().width > 300,
      marked: !!rail && rail.getAttribute('data-rail-open') === 'true',
    };
  });
  expect(at.count, 'exactly one thing has the focus').toBe(1);
  expect({ wide: at.wide, marked: at.marked }, `the rail is open exactly while it has the focus (on ${at.name})`).toEqual({
    wide: at.inRail,
    marked: at.inRail,
  });
  return at.name;
}

async function backKey(page: Page, type: 'rawKeyDown' | 'keyUp', repeat = false): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchKeyEvent', {
    type,
    autoRepeat: repeat,
    windowsVirtualKeyCode: 10009,
    nativeVirtualKeyCode: 10009,
    key: 'XF86Back',
    code: '',
  });
  await cdp.detach();
}

async function down(page: Page, key: RailTry, repeat: boolean): Promise<void> {
  if (key === 'back') await backKey(page, 'rawKeyDown', repeat);
  else await page.keyboard.down(key === 'numpad enter' ? 'NumpadEnter' : KEYS[key]);
}

async function up(page: Page, key: RailTry): Promise<void> {
  if (key === 'back') await backKey(page, 'keyUp');
  else await page.keyboard.up(key === 'numpad enter' ? 'NumpadEnter' : KEYS[key]);
}

/** Presses `keys` one after another; gives what has the focus after each. */
export async function railPress(page: Page, ...keys: RailTry[]): Promise<string[]> {
  const after: string[] = [];
  for (const key of keys) {
    await down(page, key, false);
    await oneFocus(page);
    await up(page, key);
    after.push(await oneFocus(page));
  }
  return after;
}

/** Holds `key` down for its press and `repeats` repeats, then lets it go;
 *  gives what has the focus after the press and after each repeat. */
export async function railHold(page: Page, key: RailTry, repeats: number): Promise<string[]> {
  const after: string[] = [];
  await down(page, key, false);
  after.push(await oneFocus(page));
  for (let i = 0; i < repeats; i++) {
    // A second keydown of a key that is down is a repeat (KeyboardEvent.repeat).
    await down(page, key, true);
    after.push(await oneFocus(page));
  }
  await up(page, key);
  await oneFocus(page);
  return after;
}
