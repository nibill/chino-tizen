// The app's stylesheet as the oldest TV engine the app runs on reads it
// (Chromium 56, Tizen 4.0), with nothing changed for a newer one. Tailwind
// writes four things that engine drops, and each takes something with it:
//
// - colours in the space-separated notation, `rgb(88 166 255 / 0.5)`
//   (Chromium 65): the declaration goes, a background or a border with it.
//   Written here as `rgba(88, 166, 255, 0.5)`, the same colour.
// - colours as four or eight hex digits, `#0000` (Chromium 62): a ring's
//   and a shadow's start, so the box-shadow that uses them. Written as
//   `rgba(0, 0, 0, 0)`.
// - `inset` (Chromium 87): written as `top`, `right`, `bottom` and `left`.
// - a selector it doesn't know, such as `:where()` (Chromium 88) or
//   `:focus-visible` (86), in a list with others: the engine drops the whole
//   rule, also for the selectors it knows (`button` loses its reset). The
//   rule is split in two, those it knows and the others, side by side with
//   the same declarations: the same cascade for an engine that knows them all.
//
// And the prefixes Chromium 56 takes (autoprefixer, in postcss.config.js),
// such as `::-webkit-input-placeholder` beside `::placeholder` (57).
//
// What can't be written in other words - a flex box's `gap`, `aspect-ratio`,
// a grid - is left as it is: the app's markup has to do without it.

/** Pseudo-classes and functions the oldest engine doesn't know in a selector. */
const UNKNOWN_SELECTOR = /:(where|is|has|focus-visible|focus-within)\b/;

/** The top-level parts of `text`, split at the characters of `at` (a `/`
 *  is a part of its own), what is in parentheses kept whole. */
function topLevel(text, at) {
  const parts = [];
  let depth = 0;
  let part = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth === 0 && at.includes(ch)) {
      parts.push(part);
      if (ch === '/') parts.push('/');
      part = '';
      continue;
    }
    part += ch;
  }
  parts.push(part);
  return parts.map((p) => p.trim()).filter((p) => p !== '');
}

/** `rgb(r g b / a)` and `rgba(r g b / a)` written with commas. */
export function commaColours(value) {
  let out = '';
  let from = 0;
  const find = /\brgba?\(/g;
  for (let m = find.exec(value); m; m = find.exec(value)) {
    // The arguments: up to the parenthesis that closes this one.
    let depth = 1;
    let end = m.index + m[0].length;
    for (; end < value.length && depth > 0; end++) {
      if (value[end] === '(') depth++;
      if (value[end] === ')') depth--;
    }
    const inner = value.slice(m.index + m[0].length, end - 1);
    out += value.slice(from, m.index);
    from = end;
    find.lastIndex = end;
    if (topLevel(inner, ',').length > 1) {
      out += value.slice(m.index, end);
      continue;
    }
    const parts = topLevel(inner, ' /');
    const slash = parts.indexOf('/');
    const channels = slash >= 0 ? parts.slice(0, slash) : parts;
    const alpha = slash >= 0 ? parts.slice(slash + 1).join(' ') : '';
    if (channels.length !== 3) {
      out += value.slice(m.index, end);
      continue;
    }
    out += alpha ? `rgba(${channels.join(', ')}, ${alpha})` : `rgb(${channels.join(', ')})`;
  }
  return out + value.slice(from);
}

/** `#rgba` and `#rrggbbaa` as `rgba()`. */
export function hexAlpha(value) {
  return value.replace(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{4})\b/g, (_, hex) => {
    const long = hex.length === 4 ? hex.replace(/./g, (d) => d + d) : hex;
    const [r, g, b, a] = [0, 2, 4, 6].map((i) => parseInt(long.slice(i, i + 2), 16));
    return `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 1000) / 1000})`;
  });
}

/** The plugin. */
export default function oldEngines() {
  return {
    postcssPlugin: 'old-engines',
    Declaration(decl) {
      if (decl.prop === 'inset') {
        const v = topLevel(decl.value, ' ');
        const [top, right = top, bottom = top, left = right] = v;
        for (const [prop, value] of [
          ['top', top],
          ['right', right],
          ['bottom', bottom],
          ['left', left],
        ]) {
          decl.cloneBefore({ prop, value });
        }
        decl.remove();
        return;
      }
      const value = hexAlpha(commaColours(decl.value));
      if (value !== decl.value) decl.value = value;
    },
    Rule(rule) {
      if (rule.parent && rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
      const selectors = rule.selectors;
      const unknown = selectors.filter((s) => UNKNOWN_SELECTOR.test(s));
      if (unknown.length === 0 || unknown.length === selectors.length) return;
      rule.cloneBefore({ selectors: selectors.filter((s) => !UNKNOWN_SELECTOR.test(s)) });
      rule.selectors = unknown;
    },
  };
}
oldEngines.postcss = true;
