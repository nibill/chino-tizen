// The engine of an older TV, as far as a stylesheet goes: what it doesn't
// know, it leaves out. The app's stylesheets are handed to the page without
// the rules that name :focus-visible - a rule goes whole where one of its
// selectors isn't known - and without `gap` and `aspect-ratio`, which nothing
// in the addons' templates may need. Chromium still runs the page: this says
// nothing of an old engine's JavaScript.
import type { Page } from '@playwright/test';

/** The stylesheet `css` as an engine reads it that knows neither
 *  :focus-visible nor a gap in a flex box nor aspect-ratio. */
export function asOldEngine(css: string): string {
  return css
    .replace(/[^{}]*:focus-visible[^{}]*\{[^{}]*\}/g, '')
    .replace(/([{;])\s*(?:(?:row-|column-)?gap|aspect-ratio)\s*:[^;}]*;?/g, '$1')
    .replace(/([{;])\s*(?:(?:row-|column-)?gap|aspect-ratio)\s*:[^;}]*;?/g, '$1');
}

/** Hands `page` the app's stylesheets as an older engine reads them. Gives
 *  how many it handed out. */
export async function oldEngine(page: Page): Promise<() => number> {
  let sheets = 0;
  await page.route('**/*.css', async (route) => {
    const answer = await route.fetch();
    sheets++;
    await route.fulfill({ response: answer, body: asOldEngine(await answer.text()) });
  });
  return () => sheets;
}

/** What the oldest engine the app runs on (Chromium 56) makes of the
 *  stylesheets the page holds now, done to them in place: a rule whose
 *  selector names what it doesn't know (`:where()`, `:is()`, `:has()`,
 *  `:focus-visible`) goes whole; `gap`, `row-gap`, `column-gap` and
 *  `aspect-ratio` go; `display: grid` goes, so the box is laid out as a block.
 *  Gives how many rules it changed. */
export function asChromium56InPlace(page: Page): Promise<number> {
  return page.evaluate(() => {
    let changed = 0;
    const walk = (list: CSSRuleList, owner: CSSStyleSheet | CSSGroupingRule) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const rule = list[i];
        if (rule instanceof CSSStyleRule) {
          if (/:(where|is|has|focus-visible)\b/.test(rule.selectorText)) {
            owner.deleteRule(i);
            changed++;
            continue;
          }
          let touched = false;
          for (const prop of ['gap', 'row-gap', 'column-gap', 'aspect-ratio']) {
            if (rule.style.getPropertyValue(prop)) {
              rule.style.removeProperty(prop);
              touched = true;
            }
          }
          if (/grid/.test(rule.style.getPropertyValue('display'))) {
            rule.style.removeProperty('display');
            touched = true;
          }
          if (touched) changed++;
        } else if (rule instanceof CSSGroupingRule) {
          walk(rule.cssRules, rule);
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules, sheet);
    return changed;
  });
}

/** Every element on the page: where it stands, how big it is, and the
 *  colours it is drawn in - one line each, in document order. */
export function drawn(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.body.querySelectorAll('*')).map((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const box = [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10).join(' ');
      const id = el.getAttribute('aria-label') ?? (el.children.length === 0 ? (el.textContent ?? '').trim().slice(0, 24) : '');
      return `${el.tagName.toLowerCase()} "${id}" ${box} | ${s.backgroundColor} ${s.color} ${s.borderTopColor} ${s.boxShadow} ${s.outlineStyle}`;
    }),
  );
}
