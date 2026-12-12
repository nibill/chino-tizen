// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTION_TIMEOUT_MS,
  CANCEL,
  NOT_ANSWERED,
  PageActions,
  TOASTS_AT_ONCE,
  TOAST_MS,
  Toasts,
  actionBody,
  actionFailed,
  actionId,
  actionPath,
  actionsFor,
  outcomeOf,
  questionOf,
  sendAction,
  toastOf,
  withinTime,
  type ActionOutcome,
} from './contributionActions.ts';
import type { ContentAction, ContentAnswer, Timers } from './contributionContent.ts';
import type { Stop } from './requests.ts';

// An addon's actions (docs/chino, addons in the apps, 19.7, change 19.C17,
// stage 4): the request, what it came to, the question, one send per button,
// the toasts, and a page's actions on a clock of their own.

class Clock implements Timers {
  now = 0;
  private next = 1;
  private timers = new Map<number, { at: number; run: () => void }>();
  setTimeout(run: () => void, ms: number): unknown {
    const id = this.next++;
    this.timers.set(id, { at: this.now + ms, run });
    return id;
  }
  clearTimeout(timer: unknown): void {
    this.timers.delete(timer as number);
  }
  pending(): number {
    return this.timers.size;
  }
  advance(ms: number): void {
    const until = this.now + ms;
    for (;;) {
      let first: [number, { at: number; run: () => void }] | null = null;
      for (const entry of this.timers) if (entry[1].at <= until && (!first || entry[1].at < first[1].at)) first = entry;
      if (!first) break;
      this.timers.delete(first[0]);
      this.now = first[1].at;
      first[1].run();
    }
    this.now = until;
  }
}

function later<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const settled = () => new Promise((r) => setImmediate(r));

const C = { addon: 'sample', key: 'kept' };
const KEEP: ContentAction = { key: 'keep', label: 'keep', with: { id: 3 }, danger: false, confirm: '' };
const LET_GO: ContentAction = { key: 'let-go', label: 'let go', with: { id: 3 }, danger: true, confirm: 'Let go of Sintel?' };

test("19.C17: an action's route is portal-api's, its body its values as JSON", () => {
  assert.equal(actionPath(C, 'let-go'), '/api/portal/contributions/chino/sample/kept/actions/let-go');
  assert.equal(actionPath({ addon: 'a b', key: 'k/1' }, 'x?y'), '/api/portal/contributions/chino/a%20b/k%2F1/actions/x%3Fy');
  assert.equal(actionBody(KEEP), '{"id":3}');
  assert.equal(actionBody({ with: { title: 'Wing "It!"', id: 7 } }), '{"title":"Wing \\"It!\\"","id":7}');
  assert.equal(actionBody({ with: {} }), '{}');
});

test('19.C17: what an answer comes to: taken with its toast for a 2xx, refused for a 4xx, else not answered', () => {
  assert.deepEqual(outcomeOf(200, { done: { toast: 'Kept Sintel.' } }), { kind: 'done', toast: 'Kept Sintel.' });
  assert.deepEqual(outcomeOf(204, null), { kind: 'done', toast: '' });
  assert.deepEqual(outcomeOf(299, {}), { kind: 'done', toast: '' });
  assert.deepEqual(outcomeOf(300, {}), { kind: 'failed', refused: false, status: 300 });
  assert.deepEqual(outcomeOf(199, {}), { kind: 'failed', refused: false, status: 199 });
  assert.deepEqual(outcomeOf(400, null), { kind: 'failed', refused: true, status: 400 });
  assert.deepEqual(outcomeOf(409, null), { kind: 'failed', refused: true, status: 409 });
  assert.deepEqual(outcomeOf(499, null), { kind: 'failed', refused: true, status: 499 });
  assert.deepEqual(outcomeOf(500, null), { kind: 'failed', refused: false, status: 500 });
  assert.deepEqual(outcomeOf(502, null), { kind: 'failed', refused: false, status: 502 });
  assert.deepEqual(outcomeOf(0, null), { kind: 'failed', refused: false, status: 0 });
  assert.deepEqual(NOT_ANSWERED, { kind: 'failed', refused: false, status: null });
});

test("19.C17: a toast is done.toast, plain and cut at 120; nothing else is one", () => {
  assert.equal(toastOf({ done: { toast: '  Kept\u0007 Sintel. ' } }), 'Kept  Sintel.');
  assert.equal(toastOf({ done: { toast: 'x'.repeat(200) } }).length, 120);
  assert.equal(toastOf({ done: { toast: 7 } }), '');
  assert.equal(toastOf({ done: 'Kept' }), '');
  assert.equal(toastOf({ done: ['Kept'] }), '');
  assert.equal(toastOf({ toast: 'Kept' }), '');
  assert.equal(toastOf(['Kept']), '');
  assert.equal(toastOf(null), '');
  assert.equal(toastOf('Kept'), '');
});

test('19.C17: the words: the question, the failed sentence, the actions of a row', () => {
  assert.equal(questionOf(KEEP), null, 'no question declared: sent at once');
  assert.deepEqual(questionOf(LET_GO), { title: 'let go', sentence: 'Let go of Sintel?', cancel: 'cancel', confirm: 'let go', danger: true });
  assert.equal(questionOf({ ...LET_GO, danger: false })?.danger, false);
  assert.equal(CANCEL, 'cancel');
  assert.equal(actionFailed(true, 'requests'), "That didn't work: requests refused it.");
  assert.equal(actionFailed(false, 'requests'), "That didn't work: requests didn't answer.");
  assert.equal(actionsFor('Wing It!'), 'actions for Wing It!');
});

test('19.C17: one button is an action by its key and its values, whatever their order', () => {
  assert.equal(actionId({ key: 'a', with: { x: 1, y: 'b' } }), actionId({ key: 'a', with: { y: 'b', x: 1 } }));
  assert.notEqual(actionId({ key: 'a', with: { x: 1 } }), actionId({ key: 'a', with: { x: 2 } }));
  assert.notEqual(actionId({ key: 'a', with: { x: 1 } }), actionId({ key: 'b', with: { x: 1 } }));
  assert.notEqual(actionId({ key: 'a', with: { x: 1 } }), actionId({ key: 'a', with: { x: '1' } }));
});

test('19.C17: sendAction posts the route and the body for the account still active; another active sends nothing', async () => {
  const posted: [string, string][] = [];
  const post = async (path: string, body: string): Promise<ContentAnswer> => {
    posted.push([path, body]);
    return { status: 200, body: { done: { toast: 'Kept Sintel.' } } };
  };
  assert.deepEqual(await sendAction(() => true, post, C, KEEP), { kind: 'done', toast: 'Kept Sintel.' });
  assert.deepEqual(posted, [['/api/portal/contributions/chino/sample/kept/actions/keep', '{"id":3}']]);
  assert.deepEqual(await sendAction(() => false, post, C, KEEP), { kind: 'dropped' });
  assert.equal(posted.length, 1);
  assert.deepEqual(
    await sendAction(() => {
      throw new Error('accounts unreadable');
    }, post, C, KEEP),
    NOT_ANSWERED,
  );
  assert.deepEqual(await sendAction(() => true, () => Promise.reject(new TypeError('Failed to fetch')), C, KEEP), NOT_ANSWERED);
  assert.deepEqual(await sendAction(() => true, async () => ({ status: 409, body: null }), C, KEEP), { kind: 'failed', refused: true, status: 409 });
  assert.equal(posted.length, 1);
});

test('19.C17: an action waits 15 s at the most: then it is not answered and its stop is pulled; one in time clears the timer', async () => {
  const clock = new Clock();
  let stopped: Stop | null = null;
  const slow = later<ActionOutcome>();
  const waited = withinTime(clock, ACTION_TIMEOUT_MS, (stop) => {
    stopped = stop;
    return slow.promise;
  });
  clock.advance(ACTION_TIMEOUT_MS - 1);
  assert.equal(stopped!.stopped, false);
  clock.advance(1);
  assert.deepEqual(await waited, NOT_ANSWERED);
  assert.equal(stopped!.stopped, true);
  slow.resolve({ kind: 'done', toast: 'late' });
  await settled();

  const quick = later<ActionOutcome>();
  let quickStop: Stop | null = null;
  const inTime = withinTime(clock, ACTION_TIMEOUT_MS, (stop) => {
    quickStop = stop;
    return quick.promise;
  });
  quick.resolve({ kind: 'done', toast: 'Kept.' });
  assert.deepEqual(await inTime, { kind: 'done', toast: 'Kept.' });
  assert.equal(clock.pending(), 0, 'the timer is cleared');
  assert.equal(quickStop!.stopped, false);

  assert.deepEqual(await withinTime(clock, 10, () => Promise.reject(new Error('broke'))), NOT_ANSWERED);
  assert.deepEqual(
    await withinTime(clock, 10, () => {
      throw new Error('threw');
    }),
    NOT_ANSWERED,
  );
});

test('19.C17: the toasts: the newest last, three at the most, each gone after five seconds; cleared, none of their timers runs', () => {
  const clock = new Clock();
  let told = 0;
  const t = new Toasts(clock, () => told++);
  t.show('');
  assert.equal(told, 0, 'nothing for no words');
  t.show('one');
  clock.advance(1000);
  t.show('two');
  t.show('three');
  t.show('four');
  assert.equal(TOASTS_AT_ONCE, 3);
  assert.deepEqual(t.shown().map((x) => x.text), ['two', 'three', 'four']);
  assert.equal(clock.pending(), 3, "the oldest one's timer went with it");
  clock.advance(TOAST_MS - 1);
  assert.equal(t.shown().length, 3);
  clock.advance(1);
  assert.deepEqual(t.shown().map((x) => x.text), [], 'five seconds after they came');
  t.show('again');
  const before = told;
  t.clear();
  assert.deepEqual(t.shown(), []);
  assert.equal(told, before + 1);
  assert.equal(clock.pending(), 0);
  assert.equal(TOAST_MS, 5000);
});

function page(opts: { account?: () => string | null } = {}) {
  const clock = new Clock();
  const sends: { account: string; action: ContentAction; stop: Stop; answer: ReturnType<typeof later<ActionOutcome>> }[] = [];
  let account: string | null = 'viewer';
  let readAgain = 0;
  let readListAgain = 0;
  let changes = 0;
  const actions = new PageActions({
    addonTitle: 'Sample addon',
    timers: clock,
    account: opts.account ?? (() => account),
    send: (a, action, stop) => {
      const answer = later<ActionOutcome>();
      sends.push({ account: a, action, stop, answer });
      return answer.promise;
    },
    readAgain: () => readAgain++,
    readListAgain: () => readListAgain++,
  });
  actions.subscribe(() => changes++);
  return {
    actions,
    clock,
    sends,
    become: (a: string | null) => {
      account = a;
    },
    reads: () => ({ readAgain, readListAgain }),
    changes: () => changes,
  };
}

test('19.C17: a button pressed sends its action for the account active; it rests until it came to something, and a press meanwhile sends nothing', async () => {
  const { actions, sends, reads } = page();
  const before = actions.shown();
  actions.press(KEEP);
  assert.notEqual(actions.shown(), before, 'a new picture for the screen');
  assert.equal(actions.busy(KEEP), true);
  assert.equal(actions.shown().busy.has(actionId(KEEP)), true);
  assert.equal(actions.busy({ ...KEEP, with: { id: 4 } }), false, "another row's");
  actions.press(KEEP);
  assert.equal(sends.length, 1);
  assert.equal(sends[0].account, 'viewer');
  sends[0].answer.resolve({ kind: 'done', toast: 'Kept Sintel.' });
  await settled();
  assert.equal(actions.busy(KEEP), false);
  assert.equal(actions.shown().busy.size, 0);
  assert.deepEqual(actions.shown().toasts.map((t) => t.text), ['Kept Sintel.']);
  assert.deepEqual(reads(), { readAgain: 1, readListAgain: 0 });
  actions.press(KEEP);
  assert.equal(sends.length, 2, 'sent again once it rests no more');
});

test('19.C17: an action with a question asks it first; cancel sends nothing, confirm sends it once', async () => {
  const { actions, sends } = page();
  actions.press(LET_GO);
  assert.equal(actions.shown().asking, LET_GO);
  assert.equal(sends.length, 0);
  actions.cancel();
  assert.equal(actions.shown().asking, null);
  assert.equal(sends.length, 0);
  actions.confirm();
  assert.equal(sends.length, 0, 'nothing asked, nothing confirmed');
  actions.press(LET_GO);
  actions.confirm();
  assert.equal(actions.shown().asking, null);
  assert.equal(sends.length, 1);
  assert.equal(actions.busy(LET_GO), true);
  actions.press(LET_GO);
  actions.confirm();
  assert.equal(sends.length, 1, 'confirmed again while it is sent: nothing more is sent');
  const changes = page();
  changes.actions.cancel();
  assert.equal(changes.changes(), 0, 'nothing to cancel changes nothing');
});

test('19.C17: failed, the banner says so and nothing is read again; a 404 asks for the list; the banner stands until one works', async () => {
  const { actions, sends, reads } = page();
  actions.press(KEEP);
  sends[0].answer.resolve({ kind: 'failed', refused: true, status: 409 });
  await settled();
  assert.deepEqual(actions.shown().failure, { sentence: "That didn't work: Sample addon refused it.", at: 1 });
  assert.deepEqual(actions.shown().toasts, []);
  assert.deepEqual(reads(), { readAgain: 0, readListAgain: 0 });
  actions.press(KEEP);
  sends[1].answer.resolve({ kind: 'failed', refused: true, status: 409 });
  await settled();
  assert.deepEqual(actions.shown().failure, { sentence: "That didn't work: Sample addon refused it.", at: 2 }, 'the same words, a new failure');
  actions.press(KEEP);
  sends[2].answer.resolve({ kind: 'failed', refused: true, status: 404 });
  await settled();
  assert.deepEqual(reads(), { readAgain: 0, readListAgain: 1 });
  actions.press(KEEP);
  sends[3].answer.resolve(NOT_ANSWERED);
  await settled();
  assert.equal(actions.shown().failure?.sentence, "That didn't work: Sample addon didn't answer.");
  actions.press(KEEP);
  sends[4].answer.resolve({ kind: 'done', toast: '' });
  await settled();
  assert.equal(actions.shown().failure, null);
  assert.deepEqual(actions.shown().toasts, [], 'no words, no toast');
  assert.deepEqual(reads(), { readAgain: 1, readListAgain: 1 });
});

test('19.C17: an action not answered in 15 s: the banner, the button rests no more, and its stop is pulled', async () => {
  const { actions, sends, clock } = page();
  actions.press(KEEP);
  clock.advance(ACTION_TIMEOUT_MS);
  await settled();
  assert.equal(sends[0].stop.stopped, true);
  assert.equal(actions.busy(KEEP), false);
  assert.equal(actions.shown().failure?.sentence, "That didn't work: Sample addon didn't answer.");
  sends[0].answer.resolve({ kind: 'done', toast: 'late' });
  await settled();
  assert.deepEqual(actions.shown().toasts, [], 'what came after its time counts for nothing');
});

test('19.C17: with nobody active, or another account active by the time it came to something, nothing is sent or shown', async () => {
  const { actions, sends, become, reads } = page();
  become(null);
  actions.press(KEEP);
  assert.equal(sends.length, 0);
  assert.equal(actions.busy(KEEP), false);
  become('viewer');
  actions.press(KEEP);
  become('other');
  sends[0].answer.resolve({ kind: 'done', toast: 'Kept.' });
  await settled();
  assert.deepEqual(actions.shown().toasts, []);
  assert.deepEqual(reads(), { readAgain: 0, readListAgain: 0 });
  assert.equal(actions.busy(KEEP), false, 'it rests no more');
  actions.press(KEEP);
  sends[1].answer.resolve({ kind: 'failed', refused: true, status: 404 });
  become('viewer');
  await settled();
  assert.equal(actions.shown().failure, null, 'sent for other, came to something for viewer: nothing');
  assert.equal(sends[1].account, 'other');
  become('viewer');
  actions.press(KEEP);
  sends[2].answer.resolve({ kind: 'dropped' });
  await settled();
  assert.equal(actions.shown().failure, null);
  assert.deepEqual(actions.shown().toasts, []);
  const throwing = page({
    account: () => {
      throw new Error('accounts unreadable');
    },
  });
  throwing.actions.press(KEEP);
  assert.equal(throwing.sends.length, 0);
});

test('19.C17: once the page went, an action under way settles nothing, nothing more is sent, and the toasts go', async () => {
  const { actions, sends, reads, clock } = page();
  actions.press(KEEP);
  sends[0].answer.resolve({ kind: 'done', toast: 'Kept.' });
  await settled();
  actions.press({ ...KEEP, with: { id: 4 } });
  actions.stop();
  assert.deepEqual(actions.shown().toasts, []);
  assert.equal(clock.pending(), 1, "only the send's own timer is left");
  sends[1].answer.resolve({ kind: 'failed', refused: true, status: 404 });
  await settled();
  assert.equal(actions.shown().failure, null);
  assert.deepEqual(reads(), { readAgain: 1, readListAgain: 0 });
  actions.press(KEEP);
  actions.press(LET_GO);
  assert.equal(sends.length, 2);
  assert.equal(actions.shown().asking, null);
});
