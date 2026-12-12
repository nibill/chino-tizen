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

test('19.C17: OK acts on its keydown, and a held OK on its repeats, as before', () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown('a', PLAIN, false), 'enter');
  assert.equal(ok.keydown('a', PLAIN, true), 'enter');
  assert.equal(ok.keydown('a', PLAIN, false), 'enter', 'no keyup since: a repeat the event does not mark');
  assert.equal(ok.keyup('a'), 'nothing');
  assert.equal(ok.keydown(null, null, false), 'nothing', 'nothing focused');
});

test("19.C17: an item that acts once a press: a held OK's repeats don't press it, a fresh press does", () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown('send', ONCE, false), 'enter');
  assert.equal(ok.keydown('send', ONCE, true), 'nothing');
  // The press opened a question: its button is there before the repeat.
  assert.equal(ok.keydown('cancel', ONCE, false), 'nothing', 'unmarked, but no keyup came: a repeat');
  assert.equal(ok.keyup('cancel'), 'nothing');
  assert.equal(ok.keydown('cancel', ONCE, false), 'enter');
});

test('19.C17: once a press acted on an item that acts once a press, its repeats press nothing wherever the focus goes, until the key is let go', () => {
  const ok = new OkPresses<string>();
  // keep sent; the page read again puts the focus on a card, or the rail.
  assert.equal(ok.keydown('keep', ONCE, false), 'enter');
  assert.equal(ok.keydown('card', PLAIN, true), 'nothing');
  assert.equal(ok.keydown('more', PLAIN, false), 'nothing', 'unmarked, but no keyup came');
  assert.equal(ok.keyup('more'), 'nothing');
  assert.equal(ok.keydown('more', PLAIN, false), 'enter', 'a fresh press');
  assert.equal(ok.keydown('more', PLAIN, true), 'enter', 'a plain press repeats as before');
  ok.keyup('more');
  // Lost keys end it too.
  ok.keydown('keep', ONCE, false);
  ok.lost();
  ok.keydown('card', PLAIN, false);
  assert.equal(ok.keydown('card', PLAIN, true), 'enter');
});

test('19.C17: an item with a held OK: OK on its keyup where let go before it repeats, the hold at its first repeat, once', () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown('row', HOLDS, false), 'nothing', 'a press is no hold yet');
  assert.equal(ok.keyup('row'), 'enter');

  assert.equal(ok.keydown('row', HOLDS, false), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, true), 'hold');
  assert.equal(ok.keydown('row', HOLDS, true), 'nothing', 'held once');
  // The actions opened: what has the focus there isn't pressed by the press.
  assert.equal(ok.keydown('menu', PLAIN, true), 'nothing');
  assert.equal(ok.keyup('menu'), 'nothing', 'a hold is no OK when it is let go');
  assert.equal(ok.keydown('menu', PLAIN, false), 'enter', 'a fresh press');
});

test('19.C17: an item with a held OK acts on no press but its own: a key held elsewhere that the focus comes back to it with does nothing', () => {
  const ok = new OkPresses<string>();
  // OK held on a row's action: picked, its actions go and the row has the
  // focus again while the key repeats.
  assert.equal(ok.keydown('keep longer', PLAIN, false), 'enter');
  assert.equal(ok.keydown('row', HOLDS, true), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, true), 'nothing');
  assert.equal(ok.keyup('row'), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, false), 'nothing');
  assert.equal(ok.keyup('row'), 'enter', 'a press of its own');
});

test('19.C17: a press of an item with a held OK that the focus left does nothing', () => {
  const ok = new OkPresses<string>();
  ok.keydown('row', HOLDS, false);
  assert.equal(ok.keydown('other', PLAIN, true), 'nothing');
  assert.equal(ok.keyup('other'), 'nothing');
  ok.keydown('row', HOLDS, false);
  assert.equal(ok.keyup('other'), 'nothing', 'let go elsewhere');
  assert.equal(ok.keyup('row'), 'nothing', 'one keyup ends the press');
});

test('19.C17: keys gone elsewhere end the press without its keyup: the next keydown is fresh', () => {
  const ok = new OkPresses<string>();
  ok.keydown('send', ONCE, false);
  ok.lost();
  assert.equal(ok.keydown('send', ONCE, false), 'enter');
  ok.keyup('send');
  ok.keydown('row', HOLDS, false);
  ok.lost();
  assert.equal(ok.keyup('row'), 'nothing', 'a press that ended is no OK');
  assert.equal(ok.keydown('row', HOLDS, false), 'nothing');
  assert.equal(ok.keydown('row', HOLDS, true), 'hold');
});

test('19.C17: a keydown on nothing focused starts no hold; one on an item without a hold starts none either', () => {
  const ok = new OkPresses<string>();
  assert.equal(ok.keydown(null, null, false), 'nothing');
  assert.equal(ok.keydown('a', PLAIN, true), 'enter', 'no press with a hold went down: as before');
  ok.keyup('a');
  ok.keydown('a', PLAIN, false);
  assert.equal(ok.keydown('a', PLAIN, true), 'enter');
  assert.equal(ok.keyup('a'), 'nothing');
});
