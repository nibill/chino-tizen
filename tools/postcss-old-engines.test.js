// The stylesheet in the words the oldest TV engine reads
// (tools/postcss-old-engines.js): what it writes, run through PostCSS.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import oldEngines, { commaColours, hexAlpha } from './postcss-old-engines.js';

const run = async (css) => (await postcss([oldEngines()]).process(css, { from: undefined })).css.replace(/\}\s+/g, '}');

test('a colour in the space-separated notation is written with commas, its alpha kept', () => {
  assert.equal(commaColours('rgb(59 130 246 / 0.5)'), 'rgba(59, 130, 246, 0.5)');
  assert.equal(commaColours('rgb(88 166 255 / var(--tw-bg-opacity, 1))'), 'rgba(88, 166, 255, var(--tw-bg-opacity, 1))');
  assert.equal(commaColours('rgb(11 15 25 / 0) var(--tw-gradient-to-position)'), 'rgba(11, 15, 25, 0) var(--tw-gradient-to-position)');
  assert.equal(commaColours('rgb(0 0 0)'), 'rgb(0, 0, 0)');
  assert.equal(commaColours('0 0 0 1px rgb(0 0 0 / .1), 0 1px 2px rgb(0 0 0 / .2)'), '0 0 0 1px rgba(0, 0, 0, .1), 0 1px 2px rgba(0, 0, 0, .2)');
});

test('a colour already written with commas, or not a colour at all, stays as it is', () => {
  assert.equal(commaColours('rgba(1, 2, 3, 0.5)'), 'rgba(1, 2, 3, 0.5)');
  assert.equal(commaColours('rgb(var(--c))'), 'rgb(var(--c))');
  assert.equal(commaColours('1px solid #fff'), '1px solid #fff');
});

test('four and eight hex digits are written as rgba(), three and six stay', () => {
  assert.equal(hexAlpha('0 0 #0000'), '0 0 rgba(0, 0, 0, 0)');
  assert.equal(hexAlpha('#58a6ff80'), 'rgba(88, 166, 255, 0.502)');
  assert.equal(hexAlpha('#fff #0b0f19'), '#fff #0b0f19');
});

test('the plugin writes colours with commas and four or eight hex digits as rgba(), in any declaration', async () => {
  assert.equal(
    await run('.a{--tw-ring-offset-shadow:0 0 #0000;box-shadow:0 0 0 3px #58a6ff80}'),
    '.a{--tw-ring-offset-shadow:0 0 rgba(0, 0, 0, 0);box-shadow:0 0 0 3px rgba(88, 166, 255, 0.502)}',
  );
  assert.equal(await run('.a{background-color:rgb(17 22 31 / var(--tw-bg-opacity))}'), '.a{background-color:rgba(17, 22, 31, var(--tw-bg-opacity))}');
  assert.equal(await run('.a{color:#fff;border-color:#0b0f19}'), '.a{color:#fff;border-color:#0b0f19}');
});

test('inset is written as top, right, bottom and left', async () => {
  assert.equal(await run('.a{inset:0}'), '.a{top:0;right:0;bottom:0;left:0}');
  assert.equal(await run('.a{inset:1px 2px}'), '.a{top:1px;right:2px;bottom:1px;left:2px}');
  assert.equal(await run('.a{inset:1px 2px 3px 4px!important}'), '.a{top:1px!important;right:2px!important;bottom:3px!important;left:4px!important}');
});

test('a rule naming a selector the engine does not know beside ones it knows is split in two, side by side', async () => {
  assert.equal(
    await run("button,input:where([type='button']){background-color:transparent}"),
    "button{background-color:transparent}input:where([type='button']){background-color:transparent}",
  );
  assert.equal(await run('[data-focused],:focus-visible{outline:3px solid}'), '[data-focused]{outline:3px solid}:focus-visible{outline:3px solid}');
});

test('a rule of known selectors only, or of unknown ones only, stays whole', async () => {
  assert.equal(await run('a,b{color:red}'), 'a,b{color:red}');
  assert.equal(await run('abbr:where([title]){color:red}'), 'abbr:where([title]){color:red}');
});
