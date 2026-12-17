// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoDay, stepDay, todayOf } from './watchedDay.ts';

// The day control of a mark as watched (change 16.C30): a day steps by Up
// and Down in its day, month or year, and never goes past today.

const TODAY = { y: 2026, m: 12, d: 17 };

test('16.C30: today is the device\'s day, written as the server takes it', () => {
  assert.deepEqual(todayOf(new Date(2026, 11, 7, 23, 59)), { y: 2026, m: 12, d: 7 });
  assert.equal(isoDay({ y: 2026, m: 3, d: 7 }), '2026-03-07');
});

test('16.C30: a day steps back over the end of a month and a year, and forward again', () => {
  const back = stepDay({ y: 2026, m: 1, d: 1 }, 'd', -1, TODAY);
  assert.equal(isoDay(back), '2025-12-31');
  assert.equal(isoDay(stepDay(back, 'd', 1, TODAY)), '2026-01-01');
});

test('16.C30: a month keeps the day as far as the month has it', () => {
  assert.equal(isoDay(stepDay({ y: 2026, m: 3, d: 31 }, 'm', -1, TODAY)), '2026-02-28');
  assert.equal(isoDay(stepDay({ y: 2024, m: 3, d: 31 }, 'm', -1, TODAY)), '2024-02-29');
  assert.equal(isoDay(stepDay({ y: 2026, m: 1, d: 15 }, 'm', -1, TODAY)), '2025-12-15');
});

test('16.C30: a year keeps the day as far as the month has it', () => {
  assert.equal(isoDay(stepDay({ y: 2024, m: 2, d: 29 }, 'y', 1, TODAY)), '2025-02-28');
});

test('16.C30: a day later than today can not be reached by any part', () => {
  assert.deepEqual(stepDay(TODAY, 'd', 1, TODAY), TODAY);
  assert.deepEqual(stepDay(TODAY, 'm', 1, TODAY), TODAY);
  assert.deepEqual(stepDay(TODAY, 'y', 1, TODAY), TODAY);
  assert.equal(isoDay(stepDay({ y: 2026, m: 11, d: 30 }, 'm', 1, TODAY)), '2026-12-17');
});

test('16.C30: the control stops at its first year', () => {
  const first = { y: 1950, m: 1, d: 1 };
  assert.deepEqual(stepDay(first, 'd', -1, TODAY), first);
  assert.deepEqual(stepDay(first, 'y', -1, TODAY), first);
});
