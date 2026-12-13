// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RailKeys, type RailKey, type RailMove, type RailScene } from './railKeys.ts';

// The keys of the TV's rail (change 2.C7): every key, in every state - on
// the page and in the open rail, fresh and repeated - and what it comes to.

/** On a page item, a rail on the screen. */
const PAGE: RailScene = { open: false, rail: true, pageLeft: false, pageTakes: true, backLeaves: false };
/** On a page item with another left of it. */
const PAGE_LEFT: RailScene = { ...PAGE, pageLeft: true };
/** On a screen without a rail. */
const NO_RAIL: RailScene = { ...PAGE, rail: false };
/** In the open rail, the page there to go back to. */
const OPEN: RailScene = { ...PAGE, open: true };
/** In the open rail, nothing on the page to take the focus yet. */
const LOADING: RailScene = { ...OPEN, pageTakes: false };
/** The same on a screen whose BACK leaves the app (home). */
const LOADING_HOME: RailScene = { ...LOADING, backLeaves: true };

const KEYS: RailKey[] = ['left', 'up', 'right', 'down', 'ok', 'enter', 'back'];

/** Each key pressed fresh, then let go, in `scene`. */
function fresh(scene: RailScene): Record<RailKey, RailMove> {
  const out = {} as Record<RailKey, RailMove>;
  for (const key of KEYS) {
    const keys = new RailKeys();
    out[key] = keys.keydown(key, false, scene);
  }
  return out;
}

/** Each key's first repeat, in `scene` (its first keydown in the same scene). */
function repeated(scene: RailScene): Record<RailKey, RailMove> {
  const out = {} as Record<RailKey, RailMove>;
  for (const key of KEYS) {
    const keys = new RailKeys();
    keys.keydown(key, false, scene);
    out[key] = keys.keydown(key, true, scene);
  }
  return out;
}

test('2.C7: on the page only a fresh Left with nothing left of it opens the rail; every other key is the page\'s', () => {
  assert.deepEqual(fresh(PAGE), { left: 'open', up: 'pass', right: 'pass', down: 'pass', ok: 'pass', enter: 'pass', back: 'pass' });
  assert.deepEqual(fresh(PAGE_LEFT), { left: 'pass', up: 'pass', right: 'pass', down: 'pass', ok: 'pass', enter: 'pass', back: 'pass' });
  assert.deepEqual(fresh(NO_RAIL), { left: 'pass', up: 'pass', right: 'pass', down: 'pass', ok: 'pass', enter: 'pass', back: 'pass' });
});

test("2.C7: a held key's repeats on the page are the page's: a held Left never opens the rail", () => {
  assert.deepEqual(repeated(PAGE), { left: 'pass', up: 'pass', right: 'pass', down: 'pass', ok: 'pass', enter: 'pass', back: 'pass' });
  // A held Left walks the row to its first column, and stays: the next fresh
  // Left opens the rail.
  const keys = new RailKeys();
  assert.equal(keys.keydown('left', false, PAGE_LEFT), 'pass');
  assert.equal(keys.keydown('left', true, PAGE), 'pass');
  assert.equal(keys.keydown('left', false, PAGE), 'pass', 'no keyup came: a repeat the event does not mark');
  assert.equal(keys.keyup('left'), 'pass');
  assert.equal(keys.keydown('left', false, PAGE), 'open');
});

test('2.C7: in the open rail Up and Down move a row, Left and an Enter that is not OK do nothing, OK is the item\'s, Right and BACK close it', () => {
  assert.deepEqual(fresh(OPEN), { left: 'drop', up: 'up', right: 'close', down: 'down', ok: 'ok', enter: 'drop', back: 'close' });
});

test('2.C7: in the open rail a held Up or Down moves a row a repeat; a held OK acts once', () => {
  assert.deepEqual(repeated(OPEN), { left: 'drop', up: 'up', right: 'drop', down: 'down', ok: 'drop', enter: 'drop', back: 'drop' });
  const keys = new RailKeys();
  assert.equal(keys.keydown('down', false, OPEN), 'down');
  for (let i = 0; i < 5; i++) assert.equal(keys.keydown('down', true, OPEN), 'down');
  assert.equal(keys.keyup('down'), 'pass');
  // An OK that went down on the page, its repeats reaching the open rail (the
  // page's OK put the focus there): no item acts on them.
  const held = new RailKeys();
  assert.equal(held.keydown('ok', false, PAGE), 'pass');
  assert.equal(held.keydown('ok', true, OPEN), 'drop');
  assert.equal(held.keydown('ok', true, OPEN), 'drop');
  assert.equal(held.keyup('ok'), 'pass');
  assert.equal(held.keydown('ok', false, OPEN), 'ok');
});

test("2.C7: an OK that went down on the rail owns its repeats and its release wherever the focus goes", () => {
  const keys = new RailKeys();
  assert.equal(keys.keydown('ok', false, OPEN), 'ok');
  // The item's OK put the focus on the page, or opened another screen.
  assert.equal(keys.keydown('ok', true, PAGE), 'drop');
  assert.equal(keys.keydown('ok', false, PAGE), 'drop', 'unmarked, but no keyup came');
  assert.equal(keys.keyup('ok'), 'drop');
  assert.equal(keys.keydown('ok', false, PAGE), 'pass', 'a fresh press is the page\'s');
  assert.equal(keys.keyup('ok'), 'pass');
  // An OK that went down on the page is the page's, its repeats too.
  assert.equal(keys.keydown('ok', false, PAGE), 'pass');
  assert.equal(keys.keydown('ok', true, PAGE), 'pass');
  assert.equal(keys.keyup('ok'), 'pass');
});

test('2.C7: the Right or BACK that closed the rail: its repeats and release are dropped until it is let go', () => {
  for (const key of ['right', 'back'] as const) {
    const keys = new RailKeys();
    assert.equal(keys.keydown(key, false, OPEN), 'close');
    assert.equal(keys.keydown(key, true, PAGE), 'drop');
    assert.equal(keys.keydown(key, true, PAGE), 'drop');
    assert.equal(keys.keydown(key, false, PAGE), 'drop', 'unmarked, but no keyup came');
    assert.equal(keys.keyup(key), 'drop');
    assert.equal(keys.keydown(key, false, PAGE), 'pass', `a fresh ${key} is the page's`);
    // Other keys meanwhile are not held back.
    assert.equal(keys.keydown('down', false, PAGE), 'pass');
  }
});

test('2.C7: while nothing on the page can take the focus, Right leaves the rail open, and BACK is the screen\'s - once', () => {
  const keys = new RailKeys();
  assert.equal(keys.keydown('right', false, LOADING), 'drop');
  assert.equal(keys.keydown('right', true, LOADING), 'drop');
  assert.equal(keys.keyup('right'), 'pass');
  assert.equal(keys.keydown('back', false, LOADING), 'pass');
  assert.equal(keys.keydown('back', true, LOADING), 'drop', "a held BACK goes back once");
  assert.equal(keys.keyup('back'), 'drop');
  assert.equal(keys.keydown('back', false, LOADING), 'pass');
});

test('2.C7: from an open rail the app is never left: where the screen\'s BACK would leave it, BACK does nothing', () => {
  const keys = new RailKeys();
  assert.equal(keys.keydown('back', false, LOADING_HOME), 'drop');
  assert.equal(keys.keydown('back', true, LOADING_HOME), 'drop');
  assert.equal(keys.keyup('back'), 'drop');
  // With the page there, BACK closes the rail on home as anywhere.
  assert.equal(keys.keydown('back', false, { ...OPEN, backLeaves: true }), 'close');
  keys.keyup('back');
  // With the rail closed, BACK is the screen's, as it is today.
  assert.equal(keys.keydown('back', false, { ...PAGE, backLeaves: true }), 'pass');
});

test('2.C7: the window losing the keys ends every press', () => {
  const keys = new RailKeys();
  keys.keydown('right', false, OPEN);
  keys.lost();
  assert.equal(keys.keydown('right', false, PAGE), 'pass');
  keys.keydown('ok', false, OPEN);
  keys.lost();
  assert.equal(keys.keydown('ok', false, PAGE), 'pass');
  keys.keydown('left', false, PAGE_LEFT);
  keys.lost();
  assert.equal(keys.keydown('left', false, PAGE), 'open', 'no longer a repeat');
});
