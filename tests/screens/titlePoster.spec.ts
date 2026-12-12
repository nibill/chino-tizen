// A title's poster on the Samsung TV is 308 × 462 px beside the name
// (specification, chapter 6, section 6.2.4), also where the text beside it is
// taller: the poster keeps its size and doesn't stretch to the column.
import { expect, test } from '@playwright/test';
import { expectFocused } from '../fixtures/remote';
import { title } from '../fixtures/library';
import { open } from '../fixtures/screens';

const LONG = Array.from({ length: 6 }, (_, i) => `Part ${i + 1} of a long made-up description: a young woman searches the whole land for the baby dragon she once nursed back to health, and finds more than she looked for.`).join('\n\n');

const FILM = {
  id: 'long-film',
  type: 'movie',
  title: 'A Film With A Long Text',
  year: 2010,
  rating: 7.5,
  duration_ms: 888000,
  tagline: 'Longer than its poster.',
  description: LONG,
  genres: ['Animation', 'Fantasy'],
};

test('a title with a long text: the poster stays 308 × 462 beside the name', async ({ context, page, baseURL }) => {
  await open(context, page, baseURL!, {
    name: 'a title with a long text',
    answers: title(FILM),
    path: `/detail/${FILM.id}`,
    drawn: async (p) => {
      await expectFocused(p, 'Play');
      await expect(p.getByText('Part 6 of a long made-up description', { exact: false })).toBeVisible();
    },
  });
  const poster = page.getByAltText(FILM.title).locator('..');
  const column = poster.locator('xpath=following-sibling::*[1]');
  const [box, beside] = [await poster.boundingBox(), await column.boundingBox()];
  expect(box && { width: box.width, height: box.height }).toEqual({ width: 308, height: 462 });
  expect(beside!.height, 'the text beside it is taller').toBeGreaterThan(462);
  await expect(page).toHaveScreenshot('title-long-text.png');
});
