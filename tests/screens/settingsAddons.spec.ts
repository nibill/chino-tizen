// Settings say what the server's addons add (docs/chino, addons in the apps,
// 19.10, figure 19.25, 19.13; change 19.C17, stage 5): the group addons,
// last, in settings' own group and rows, there while the person's list names
// a contribution; nothing to press, and it comes into view with the last
// controls.
import { expect, test, type Page } from '@playwright/test';
import { addonServer, answerOf, listOf, LIST_PATH } from '../fixtures/addons';
import { serve, type Answer } from '../fixtures/fakeServer';
import { expectFocused, focused, inView, press, still } from '../fixtures/remote';

const UNDER_THE_BAR = { x: 0, y: 88, width: 1920, height: 992 };

/** The sample addon's list, and a second addon's page after it. */
function twoAddons(): Answer {
  const list = JSON.parse(JSON.stringify(answerOf('list').body)) as { contributions: Record<string, string>[] };
  list.contributions.push({ addon: 'requests', addonTitle: 'requests', key: 'asked', slot: 'page', template: 'list', title: 'asked', icon: '' });
  return { body: list };
}

const group = (page: Page) => page.locator('[data-addons-group]');

/** DOWN until the focus is on Report a problem, the page's last control. */
async function toTheLast(page: Page): Promise<void> {
  // Settings put the focus nowhere at first: the first arrow takes it.
  await expect(page.getByRole('heading', { name: 'Feedback' })).toBeVisible();
  for (let i = 0; i < 30 && !/Report a problem/.test(await focused(page)); i++) await press(page, 'down');
  await expectFocused(page, /Report a problem/);
}

test("settings end with the group addons: each addon by its name and what it adds, in the list's order and the app's words", async ({ context, page, baseURL }) => {
  await serve(context, page, baseURL!, addonServer({ [LIST_PATH]: twoAddons() }));
  await page.goto('/settings');
  await expect(group(page).getByRole('heading', { name: 'addons', exact: true })).toBeVisible();
  await expect(group(page)).toContainText('What the people who run this server added to the app.');
  expect(await group(page).getByRole('group').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')))).toEqual([
    "Sample addon, search · a title's page · pages",
    'requests, pages',
  ]);
  // Last of settings' groups, after the last controls.
  const headings = await page.getByRole('heading', { level: 2 }).allTextContents();
  expect(headings[headings.length - 1]).toBe('addons');
  // Nothing in it takes the focus.
  await expect(group(page).locator('[data-focused]')).toHaveCount(0);
});

test('the group comes into view with the last controls, and DOWN on them stays there and shows the page\'s end', async ({ context, page, baseURL }) => {
  await serve(context, page, baseURL!, addonServer({ [LIST_PATH]: twoAddons() }));
  await page.goto('/settings');
  await toTheLast(page);
  await still(page);
  expect(await inView(group(page))).toBe(true);
  await expect(page).toHaveScreenshot('settings-addons.png', { clip: UNDER_THE_BAR });
  await press(page, 'down');
  await still(page);
  await expectFocused(page, /Report a problem/);
  expect(await inView(group(page).getByRole('group').last())).toBe(true);
});

for (const [what, list] of [
  ['the list names nothing', listOf()],
  ['the server offers no list', null],
] as [string, Answer | null][]) {
  test(`no group where ${what}`, async ({ context, page, baseURL }) => {
    await serve(context, page, baseURL!, list ? addonServer({ [LIST_PATH]: list }) : {});
    await page.goto('/settings');
    await toTheLast(page);
    await expect(page.getByRole('heading', { name: 'Feedback' })).toBeVisible();
    await expect(group(page)).toHaveCount(0);
  });
}
