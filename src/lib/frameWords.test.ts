// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRAME_WORDS, pluralOf, railBellName, railOpenWidth } from './frameWords.ts';

// The TV's rail's words and its open width (changes 2.C7, 15.C7).

test('2.C7: the rail\'s words are lowercase, as the chapter writes them, and shows is "shows"', () => {
  const items = ['search', 'home', 'movies', 'shows', 'watchlist', 'zap', 'more', 'notifications', 'settings'] as const;
  assert.deepEqual(
    items.map((item) => FRAME_WORDS[`frame_tv_rail_${item}`]),
    ['search', 'home', 'movies', 'shows', 'watchlist', 'zap', 'more', 'notifications', 'settings'],
  );
  assert.equal(FRAME_WORDS.frame_tv_rail, 'views');
});

test('2.C7 15.C7: the bell says the exact count, a form for each number, and "notifications" with none unread', () => {
  assert.equal(railBellName(0), 'notifications');
  assert.equal(railBellName(1), 'notifications, 1 unread');
  assert.equal(railBellName(2), 'notifications, 2 unread');
  assert.equal(railBellName(120), 'notifications, 120 unread');
});

test('2.C7 15.C7: a plural takes its one form for 1 and its other form for every other number', () => {
  // English's two forms of the bell's words are written alike; a language
  // whose forms differ gets each.
  const plural = { one: '{n} title', other: '{n} titles' };
  assert.equal(pluralOf(plural, 1), '1 title');
  assert.equal(pluralOf(plural, 0), '0 titles');
  assert.equal(pluralOf(plural, 2), '2 titles');
  assert.equal(pluralOf(plural, 21), '21 titles');
});

test('2.C7: the open rail is as wide as its longest label needs, at least 248 dp and at most 320 dp', () => {
  // Lengths in px at 1920: 2 × dp.
  assert.equal(railOpenWidth(218.4), 496, 'notifications, mono 14 dp: as drawn');
  assert.equal(railOpenWidth(240), 496, 'a label of 120 dp: still 248 dp');
  assert.equal(railOpenWidth(320), 564, 'a label of 160 dp: 282 dp');
  assert.equal(railOpenWidth(800), 640, 'at most 320 dp');
});
