// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OkPresses, type OkItem } from './okPresses.ts';

// What a press of OK does (change 19.C17, stage 4): an item with a held OK
// waits for the key to repeat or be let go; one that acts once a press
// isn't pressed by a held key's repeats.

const PLAIN: OkItem = { holds: false, once: false };
const ONCE: OkItem = { holds: false, once: true };
const HOLDS: OkItem = { holds: true, once: false };
/** The screen shown. */
const S = 'screen';

test('19.C17: OK acts on its keydown, and a held OK on its repeats, as before', () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown('a', PLAIN, false, S), 'enter');
  assert.equal(ok.keydown('a', PLAIN, true, S), 'enter');
  assert.equal(ok.keydown('a', PLAIN, false, S), 'enter', 'no keyup since: a repeat the event does not mark');
  assert.equal(ok.keyup('a', S), 'nothing');
  assert.equal(ok.keydown(null, null, false, S), 'nothing', 'nothing focused');
});

test("19.C17: an item that acts once a press: a held OK's repeats don't press it, a fresh press does", () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown('send', ONCE, false, S), 'enter');
  assert.equal(ok.keydown('send', ONCE, true, S), 'nothing');
  // The press opened a question: its button is there before the repeat.
  assert.equal(ok.keydown('cancel', ONCE, false, S), 'nothing', 'unmarked, but no keyup came: a repeat');
  assert.equal(ok.keyup('cancel', S), 'nothing');
  assert.equal(ok.keydown('cancel', ONCE, false, S), 'enter');
});

test('19.C17: once a press acted on an item that acts once a press, its repeats press nothing wherever the focus goes, until the key is let go', () => {
  const ok = new OkPresses<string>();
  // keep sent; the page read again puts the focus on a card, or the rail.
  assert.equal(ok.keydown('keep', ONCE, false, S), 'enter');
  assert.equal(ok.keydown('card', PLAIN, true, S), 'nothing');
  assert.equal(ok.keydown('more', PLAIN, false, S), 'nothing', 'unmarked, but no keyup came');
  assert.equal(ok.keyup('more', S), 'nothing');
  assert.equal(ok.keydown('more', PLAIN, false, S), 'enter', 'a fresh press');
  assert.equal(ok.keydown('more', PLAIN, true, S), 'enter', 'a plain press repeats as before');
  ok.keyup('more', S);
  // Lost keys end it too.
  ok.keydown('keep', ONCE, false, S);
  ok.lost();
  ok.keydown('card', PLAIN, false, S);
  assert.equal(ok.keydown('card', PLAIN, true, S), 'enter');
});

test('19.C17: an item with a held OK: OK on its keyup where let go before it repeats, the hold at its first repeat, once', () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown('row', HOLDS, false, S), 'nothing', 'a press is no hold yet');
  assert.equal(ok.keyup('row', S), 'enter');

  assert.equal(ok.keydown('row', HOLDS, false, S), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, true, S), 'hold');
  assert.equal(ok.keydown('row', HOLDS, true, S), 'nothing', 'held once');
  // The actions opened: what has the focus there isn't pressed by the press.
  assert.equal(ok.keydown('menu', PLAIN, true, S), 'nothing');
  assert.equal(ok.keyup('menu', S), 'nothing', 'a hold is no OK when it is let go');
  assert.equal(ok.keydown('menu', PLAIN, false, S), 'enter', 'a fresh press');
});

test('19.C17: an item with a held OK acts on no press but its own: a key held elsewhere that the focus comes back to it with does nothing', () => {
  const ok = new OkPresses<string>();
  // OK held on a row's action: picked, its actions go and the row has the
  // focus again while the key repeats.
  assert.equal(ok.keydown('keep longer', PLAIN, false, S), 'enter');
  assert.equal(ok.keydown('row', HOLDS, true, S), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, true, S), 'nothing');
  assert.equal(ok.keyup('row', S), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, false, S), 'nothing');
  assert.equal(ok.keyup('row', S), 'enter', 'a press of its own');
});

test('19.C17: a press of an item with a held OK that the focus left does nothing', () => {
  const ok = new OkPresses<string>();
  ok.keydown('row', HOLDS, false, S);
  assert.equal(ok.keydown('other', PLAIN, true, S), 'nothing');
  assert.equal(ok.keyup('other', S), 'nothing');
  ok.keydown('row', HOLDS, false, S);
  assert.equal(ok.keyup('other', S), 'nothing', 'let go elsewhere');
  assert.equal(ok.keyup('row', S), 'nothing', 'one keyup ends the press');
});

test('19.C17: keys gone elsewhere end the press without its keyup: the next keydown is fresh', () => {
  const ok = new OkPresses<string>();
  ok.keydown('send', ONCE, false, S);
  ok.lost();
  assert.equal(ok.keydown('send', ONCE, false, S), 'enter');
  ok.keyup('send', S);
  ok.keydown('row', HOLDS, false, S);
  ok.lost();
  assert.equal(ok.keyup('row', S), 'nothing', 'a press that ended is no OK');
  assert.equal(ok.keydown('row', HOLDS, false, S), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, true, S), 'hold');
});

test('19.C17: a keydown on nothing focused starts no hold; one on an item without a hold starts none either', () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown(null, null, false, S), 'nothing');
  assert.equal(ok.keydown('a', PLAIN, true, S), 'enter', 'no press with a hold went down: as before');
  ok.keyup('a', S);
  ok.keydown('a', PLAIN, false, S);
  assert.equal(ok.keydown('a', PLAIN, true, S), 'enter');
  assert.equal(ok.keyup('a', S), 'nothing');
});

test('19.C17: a press belongs to the screen it went down on: on one it opened, its repeats and its release do nothing', () => {
  const ok = new OkPresses<string>();
  // OK on a notice opens a page: the key repeats there, and is let go.
  assert.equal(ok.keydown('notice', PLAIN, false, 'notices'), 'enter');
  assert.equal(ok.keydown('card', PLAIN, true, 'page'), 'nothing');
  assert.equal(ok.keydown('card', PLAIN, false, 'page'), 'nothing', 'unmarked, but no keyup came');
  assert.equal(ok.keyup('card', 'page'), 'nothing');
  assert.equal(ok.keydown('card', PLAIN, false, 'page'), 'enter', "the next press is the page's own");
  ok.keyup('card', 'page');
  // A row's press let go on another screen is no OK there.
  ok.keydown('row', HOLDS, false, 'list');
  assert.equal(ok.keyup('row', 'elsewhere'), 'nothing');
  // Back on its own screen, a press acts as before.
  ok.keydown('row', HOLDS, false, 'list');
  assert.equal(ok.keydown('row', HOLDS, true, 'list'), 'hold');
});

test('19.C17: a held key whose press went down before the keys were lost presses nothing with its repeats', () => {
  const ok = new OkPresses<string>();
  ok.keydown('a', PLAIN, false, S);
  ok.lost();
  assert.equal(ok.keydown('a', PLAIN, true, S), 'nothing');
  ok.keyup('a', S);
  assert.equal(ok.keydown('a', PLAIN, false, S), 'enter');
});
