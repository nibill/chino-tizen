// The addons' templates on the engine of an older TV (change 19.C17): they
// look as they do on a new one, and the focus shows
// (tests/fixtures/oldEngine.ts).
import { expect, test, type Page } from '@playwright/test';
import { addonServer, answerOf, held } from '../fixtures/addons';
import { serve, type Answer, type Answers } from '../fixtures/fakeServer';
import { asChromium56InPlace, asOldEngine, drawn as drawnOf, oldEngine } from '../fixtures/oldEngine';
import { still } from '../fixtures/remote';

const NOW = Date.parse('2026-12-12T18:11:08Z');
const of = (key: string, query = '') => `/api/portal/contributions/chino/sample/${key}${query}`;

interface Drawn {
  what: string;
  key: string;
  place: string;
  values?: Record<string, string>;
  answers: Answers;
  /** What is there once it is drawn. */
  there: string;
  /** Nothing on it takes the focus. */
  noFocus?: true;
}

const PLACES: Drawn[] = [
  { what: 'cards', key: 'find', place: 'group', values: { words: 'el' }, answers: { [of('find')]: answerOf('find-el') }, there: '[data-picture="shown"] >> nth=2' },
  { what: 'facts', key: 'about', place: 'section', values: { title: 'demo-sintel' }, answers: { [of('about')]: answerOf('about-sintel-kept') }, there: '[data-fact]', noFocus: true },
  { what: 'rows', key: 'discover', place: 'page', answers: { [of('discover')]: answerOf('discover') }, there: '[data-picture="shown"] >> nth=7' },
  { what: 'a list', key: 'kept', place: 'page', answers: { [of('kept')]: answerOf('kept') }, there: '[data-picture="shown"] >> nth=2' },
  {
    what: 'a page for one thing',
    key: 'title',
    place: 'page',
    values: { id: '3', kind: 'movie' },
    answers: { [of('title')]: manyActions() },
    there: '[data-look] >> nth=2',
  },
  { what: 'a page that failed', key: 'discover', place: 'page', answers: { [of('discover')]: answerOf('title-failed') }, there: '[data-state="failed"]' },
  ...(['discover', 'kept', 'title'] as const).map((key) => ({
    what: `the blocks of "${key}"`,
    key,
    place: 'page',
    values: key === 'title' ? { id: '3', kind: 'movie' } : undefined,
    answers: { [of(key)]: () => held<Answer>().promise },
    there: '[data-state="blocks"]',
    noFocus: true as const,
  })),
];

/** The page for one thing with three actions and a status. */
function manyActions(): Answer {
  const answer = answerOf('title-sintel');
  const body = JSON.parse(JSON.stringify(answer.body)) as { actions: { key: string; label: string }[]; status?: unknown };
  body.actions = ['keep', 'drop', 'ask'].map((key) => ({ ...body.actions[0], key, label: key }));
  body.status = { text: 'waiting', state: 'warning' };
  return { ...answer, body };
}

/** Every box on the page: what it is, and where it stands. */
const boxes = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('#root *')).map((el) => {
      const r = el.getBoundingClientRect();
      return `${el.tagName.toLowerCase()} ${[r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10).join(' ')}`;
    }),
  );

const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector('[data-focused="true"]');
    if (!el) return null;
    const style = getComputedStyle(el);
    return `${style.outlineStyle} ${style.outlineWidth}`;
  });

async function draw(page: Page, drawn: Drawn): Promise<{ boxes: string[]; ring: string | null }> {
  const q = new URLSearchParams({ addon: 'sample', key: drawn.key, place: drawn.place, values: JSON.stringify(drawn.values ?? {}), now: String(NOW) });
  await page.goto(`/harness/?${q.toString()}`);
  await expect(page.locator(drawn.there).first()).toBeVisible();
  await expect(page.locator('[data-picture="stand-in"]')).toHaveCount(0);
  // The focus is taken in an effect after that, and the focused card grows.
  if (!drawn.noFocus) await expect(page.locator('[data-focused="true"]')).toBeVisible();
  await still(page);
  return { boxes: await boxes(page), ring: await ring(page) };
}

for (const drawn of PLACES) {
  test(`${drawn.what} on an older engine: every box where a new one has it, and the focus shows`, async ({ context, page, baseURL }) => {
    await serve(context, page, baseURL!, addonServer(drawn.answers));
    const now = await draw(page, drawn);
    const sheets = await oldEngine(page);
    const old = await draw(page, drawn);
    expect(sheets()).toBeGreaterThan(0);
    expect(now.boxes.length).toBeGreaterThan(3);
    expect(old.boxes).toEqual(now.boxes);
    expect([now.ring, old.ring]).toEqual(drawn.noFocus ? [null, null] : ['solid 3px', 'solid 3px']);
  });
}

// The parts of an addon's actions (stage 4): the question, a row's actions,
// the banner and the toasts. The first two hold the focus.
for (const part of ['question', 'question-danger', 'row-actions', 'warning', 'toasts']) {
  test(`the actions' ${part} on an older engine: every box where a new one has it`, async ({ context, page, baseURL }) => {
    await serve(context, page, baseURL!, addonServer());
    const drawn = async () => {
      await page.goto(`/harness/?part=${part}`);
      await expect(page.locator(`[data-part="${part}"]`)).toBeVisible();
      if (part === 'question' || part === 'question-danger' || part === 'row-actions') await expect(page.locator('[data-focused="true"]')).toBeVisible();
      await still(page);
      return { boxes: await boxes(page), ring: await ring(page) };
    };
    const now = await drawn();
    const sheets = await oldEngine(page);
    const old = await drawn();
    expect(sheets()).toBeGreaterThan(0);
    expect(now.boxes.length).toBeGreaterThan(5);
    expect(old.boxes).toEqual(now.boxes);
    expect(old.ring).toEqual(now.ring);
  });
}

test("the app's focus shows on an older engine", async ({ context, page, baseURL }) => {
  await serve(context, page, baseURL!, { '/api/config': { body: { features: {} } } });
  await oldEngine(page);
  await page.goto('/search');
  await expect.poll(() => ring(page)).toBe('solid 3px');
});

// The TV's rail (change 2.C7), closed and then open with the focus on its
// current item, as the oldest engine reads the stylesheet: what it doesn't
// know taken out of it, and the rules it can't read gone.
test('2.C7: the rail closed and open on an older engine: every box where a new one has it, in the same colours, and the focus shows', async ({ context, page, baseURL }) => {
  await serve(context, page, baseURL!, addonServer());
  const look = async (old: boolean) => {
    await page.goto('/harness/?frame=rail&more=1&unread=2');
    await expect(page.locator('[data-focused="true"]')).toBeVisible();
    if (old) expect(await asChromium56InPlace(page), 'the stylesheets were read').toBeGreaterThan(0);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await still(page);
    const closed = await drawnOf(page);
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('nav[data-rail-open="true"]')).toBeVisible();
    await still(page);
    return { closed, open: await drawnOf(page) };
  };
  const now = await look(false);
  const sheets = await oldEngine(page);
  const old = await look(true);
  expect(sheets()).toBeGreaterThan(0);
  expect(old.closed).toEqual(now.closed);
  expect(old.open).toEqual(now.open);
  // The focus shows: the focused row's ring inside it, on the focused surface.
  expect(now.open.find((line) => line.startsWith('div "movies"'))).toContain('rgb(42, 49, 66)');
  expect(now.open.find((line) => line.startsWith('div "movies"'))).toContain('rgb(0, 164, 220) 0px 0px 0px 6px inset');
});

test('what an older engine leaves out of a stylesheet', () => {
  expect(asOldEngine('a{gap:1rem;color:red}b{display:flex;gap:1rem}c{color:red;row-gap:1px;column-gap:1px;margin:0}')).toBe(
    'a{color:red}b{display:flex;}c{color:red;margin:0}',
  );
  expect(asOldEngine('a{aspect-ratio:2/3}[data-focused=true],:focus-visible{outline:1px}d{top:0}')).toBe('a{}d{top:0}');
});
