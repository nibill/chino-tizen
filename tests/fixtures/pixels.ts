// What is on the screen, pixel by pixel: a picture of the page as it is
// drawn, read back, so a test can say what colour is where. A golden may
// differ in 20 pixels, more than a thin bar or a small badge covers, so the
// things that small are checked here, each by itself.
import { inflateSync } from 'node:zlib';
import type { Page } from '@playwright/test';

export type Rgb = [number, number, number];

export interface Picture {
  width: number;
  height: number;
  /** The colour at (x, y), in CSS px of the 1920-wide page. */
  at(x: number, y: number): Rgb;
}

/** A PNG as Playwright writes one: 8 bits a channel, RGB or RGBA, not
 *  interlaced. */
export function readPng(png: Buffer): Picture {
  let at = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const data: Buffer[] = [];
  while (at < png.length) {
    const length = png.readUInt32BE(at);
    const type = png.toString('latin1', at + 4, at + 8);
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || body[12] !== 0) throw new Error('only 8-bit, not interlaced');
      channels = body[9] === 6 ? 4 : body[9] === 2 ? 3 : 0;
      if (!channels) throw new Error(`colour type ${body[9]}`);
    } else if (type === 'IDAT') {
      data.push(body);
    }
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const left = i >= channels ? out[y * stride + i - channels] : 0;
      const up = y > 0 ? out[(y - 1) * stride + i] : 0;
      const corner = y > 0 && i >= channels ? out[(y - 1) * stride + i - channels] : 0;
      let v = line[i];
      if (filter === 1) v += left;
      else if (filter === 2) v += up;
      else if (filter === 3) v += Math.floor((left + up) / 2);
      else if (filter === 4) {
        const p = left + up - corner;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - corner);
        v += pa <= pb && pa <= pc ? left : pb <= pc ? up : corner;
      }
      out[y * stride + i] = v & 0xff;
    }
  }
  return {
    width,
    height,
    at(x, y) {
      const i = Math.floor(y) * stride + Math.floor(x) * channels;
      return [out[i], out[i + 1], out[i + 2]];
    },
  };
}

/** The page as it is drawn now, what moves at its end. */
export async function picture(page: Page): Promise<Picture> {
  return readPng(await page.screenshot({ animations: 'disabled', caret: 'hide' }));
}

/** `hex` as a colour. */
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** The colour written as #RRGGBB. */
export const hex = (c: Rgb): string => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** Whether `c` is `hex` within a few steps, as a screen's rounding draws it. */
export const near = (c: Rgb, want: string, steps = 3): boolean => rgb(want).every((v, i) => Math.abs(v - c[i]) <= steps);

/** The brightest colour inside a box: what text or an icon in it is drawn in. */
export function brightest(p: Picture, box: { x: number; y: number; width: number; height: number }): Rgb {
  let best: Rgb = [0, 0, 0];
  for (let y = Math.ceil(box.y); y < box.y + box.height; y++) {
    for (let x = Math.ceil(box.x); x < box.x + box.width; x++) {
      const c = p.at(x, y);
      if (c[0] + c[1] + c[2] > best[0] + best[1] + best[2]) best = c;
    }
  }
  return best;
}

/** The darkest colour inside a box. */
export function darkest(p: Picture, box: { x: number; y: number; width: number; height: number }): Rgb {
  let best: Rgb = [255, 255, 255];
  for (let y = Math.ceil(box.y); y < box.y + box.height; y++) {
    for (let x = Math.ceil(box.x); x < box.x + box.width; x++) {
      const c = p.at(x, y);
      if (c[0] + c[1] + c[2] < best[0] + best[1] + best[2]) best = c;
    }
  }
  return best;
}
