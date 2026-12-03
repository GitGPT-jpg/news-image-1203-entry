// news-image-20261203 — "The world on Thursday 3 December 2026, in one image".
//
// A newspaper front page drawn entirely in code: no photos, no downloads, no
// network. The program rasterises a 1024x1024 canvas with its own tiny 5x7
// bitmap font, encodes the pixels as a PNG with node:zlib, and writes the
// result to $MAKEFUN_OUTPUT_DIR/entry.png (default /output). The drawing is
// fully deterministic, so two runs write identical bytes.
//
// The five stories on the page were all first reported on Thursday
// 3 December 2026 (checked against the day's wire and newspaper headlines):
//  1. Kim Jong Un heads home after his first state visit to China in 44 years.
//  2. The US Senate passes the Epstein-files bill and sends it to Trump.
//  3. Ukraine appeals for air defences as 60 Patriot interceptors await
//     Pentagon approval.
//  4. Trump authorises US military aid to Syria.
//  5. Estonia closes its border with Russia indefinitely.
// The footer notes the India-New Zealand Test ending in a draw. Two famous
// deaths reported that week (Warren Buffett, Michael Caine) are deliberately
// left out: both happened on 1 December, not the 3rd.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------------------
// Palette: warm newsprint, dark ink, red accent, navy, gold.
// ---------------------------------------------------------------------------
type RGB = [number, number, number];
const PAPER: RGB = [246, 239, 221];
const PAPER_DARK: RGB = [238, 228, 202];
const INK: RGB = [26, 26, 26];
const INK_SOFT: RGB = [74, 70, 60];
const RED: RGB = [179, 39, 30];
const NAVY: RGB = [31, 58, 95];
const GOLD: RGB = [201, 162, 39];
const SKY: RGB = [168, 205, 225];
const SKY_DEEP: RGB = [110, 165, 200];
const WHITE: RGB = [255, 255, 255];
const PANEL: RGB = [255, 252, 244];

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows; each row is a 5-bit number, the
// most significant bit being the leftmost pixel. Drawn by hand for this
// entry; uppercase, lowercase, digits and the punctuation the page needs.
// ---------------------------------------------------------------------------
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  a: [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
  b: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
  c: [0x00, 0x00, 0x0e, 0x11, 0x10, 0x11, 0x0e],
  d: [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
  e: [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e],
  f: [0x06, 0x09, 0x08, 0x1e, 0x08, 0x08, 0x08],
  g: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  h: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
  i: [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
  j: [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  k: [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
  l: [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  m: [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x15],
  n: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
  o: [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
  p: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10],
  q: [0x00, 0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01],
  r: [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  s: [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
  t: [0x08, 0x08, 0x1c, 0x08, 0x08, 0x09, 0x06],
  u: [0x00, 0x00, 0x11, 0x11, 0x11, 0x13, 0x0d],
  v: [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  w: [0x00, 0x00, 0x11, 0x15, 0x15, 0x15, 0x0a],
  x: [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  y: [0x00, 0x00, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  z: [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x1f, 0, 0, 0],
  '—': [0, 0, 0, 0x1f, 0, 0, 0],
  '–': [0, 0, 0, 0x1f, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '*': [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  '#': [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '@': [0x0e, 0x11, 0x17, 0x15, 0x16, 0x10, 0x0e],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
  '[': [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e],
  ']': [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
  '·': [0, 0, 0, 0x0c, 0x0c, 0, 0],
  '’': [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '‘': [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '“': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '”': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
};

// ---------------------------------------------------------------------------
// Raster canvas: an RGBA buffer with filled shapes, lines and bitmap text.
// ---------------------------------------------------------------------------
class Canvas {
  readonly w: number;
  readonly h: number;
  readonly px: Uint8Array; // RGBA, row-major

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 4);
    this.fill(0, 0, w, h, bg);
  }

  set(x: number, y: number, c: RGB): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
    this.px[i + 3] = 255;
  }

  fill(x: number, y: number, w: number, h: number, c: RGB): void {
    // Floor everything: a fractional x would shift whole RGBA quads by bytes
    // and corrupt colours (a 0.5px offset writes R into B, G into A, ...).
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.w, Math.floor(x + w));
    const y1 = Math.min(this.h, Math.floor(y + h));
    for (let yy = y0; yy < y1; yy++) {
      let i = (yy * this.w + x0) * 4;
      for (let xx = x0; xx < x1; xx++) {
        this.px[i] = c[0];
        this.px[i + 1] = c[1];
        this.px[i + 2] = c[2];
        this.px[i + 3] = 255;
        i += 4;
      }
    }
  }

  // Horizontal band with a smooth vertical blend between two colours.
  vband(x: number, y: number, w: number, h: number, top: RGB, bottom: RGB): void {
    for (let yy = 0; yy < h; yy++) {
      const t = h <= 1 ? 0 : yy / (h - 1);
      const c: RGB = [
        Math.round(top[0] + (bottom[0] - top[0]) * t),
        Math.round(top[1] + (bottom[1] - top[1]) * t),
        Math.round(top[2] + (bottom[2] - top[2]) * t),
      ];
      this.fill(x, y + yy, w, 1, c);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  // Thick line drawn as a row of offset 1px lines (good enough at this scale).
  thickLine(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
    for (let k = -((t / 2) | 0); k <= (t / 2) | 0; k++) {
      this.line(x0, y0 + k, x1, y1 + k, c);
    }
  }

  disc(cx: number, cy: number, r: number, c: RGB): void {
    cx = Math.floor(cx);
    cy = Math.floor(cy);
    r = Math.floor(r);
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      this.fill(cx - half, cy + y, half * 2 + 1, 1, c);
    }
  }

  ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      const inner = Math.floor(Math.sqrt(Math.max(0, (r - t) * (r - t) - y * y)));
      if (half > inner) {
        this.fill(cx - half, cy + y, half - inner, 1, c);
        this.fill(cx + inner + 1, cy + y, half - inner, 1, c);
      }
    }
  }

  // Filled triangle by scanline interpolation.
  tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
    const minY = Math.min(ay, by, cy);
    const maxY = Math.max(ay, by, cy);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges: [number, number, number, number][] = [
        [ax, ay, bx, by],
        [bx, by, cx, cy],
        [cx, cy, ax, ay],
      ];
      for (const [x0, y0, x1, y1] of edges) {
        if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) {
          xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.min(...xs);
        const hi = Math.max(...xs);
        this.fill(Math.round(lo), y, Math.round(hi) - Math.round(lo) + 1, 1, c);
      }
    }
  }

  // One glyph at integer scale; returns the advance in pixels.
  glyph(x: number, y: number, ch: string, s: number, c: RGB): number {
    const g = FONT[ch] ?? FONT['?'];
    for (let row = 0; row < 7; row++) {
      const bits = g[row]!;
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) this.fill(x + col * s, y + row * s, s, s, c);
      }
    }
    return 6 * s;
  }

  text(x: number, y: number, str: string, s: number, c: RGB): number {
    let cx = x;
    for (const ch of str) cx += this.glyph(cx, y, ch, s, c);
    return cx;
  }

  textWidth(str: string, s: number): number {
    return str.length * 6 * s - s;
  }

  textCentered(cx: number, y: number, str: string, s: number, c: RGB): void {
    this.text(cx - Math.floor(this.textWidth(str, s) / 2), y, str, s, c);
  }

  // Word-wrap a paragraph to lines of at most maxChars characters.
  wrap(str: string, maxChars: number): string[] {
    const words = str.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      if (cur.length === 0) cur = w;
      else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
      else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur.length > 0) lines.push(cur);
    return lines;
  }

  paragraph(x: number, y: number, str: string, s: number, c: RGB, maxChars: number, leading: number): number {
    let yy = y;
    for (const line of this.wrap(str, maxChars)) {
      this.text(x, yy, line, s, c);
      yy += leading;
    }
    return yy;
  }
}

// ---------------------------------------------------------------------------
// PNG encoding: raw RGBA scanlines (filter 0), zlib deflate, CRC32 chunks.
// Deterministic: same pixels always give the same bytes.
// ---------------------------------------------------------------------------
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc((cv.w * 4 + 1) * cv.h);
  for (let y = 0; y < cv.h; y++) {
    const rowStart = y * (cv.w * 4 + 1);
    raw[rowStart] = 0; // filter: none
    Buffer.from(cv.px.buffer, cv.px.byteOffset + y * cv.w * 4, cv.w * 4).copy(raw, rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0);
  ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Small drawn emblems. Each is flat vector-style shapes, drawn in code.
// ---------------------------------------------------------------------------

// A flag on a pole: `stripes` are horizontal bands top to bottom; `star` draws
// a small gold star in the canton when true.
function flag(cv: Canvas, x: number, y: number, w: number, h: number, stripes: RGB[], star: boolean): void {
  const band = Math.floor(h / stripes.length);
  for (let i = 0; i < stripes.length; i++) {
    const bh = i === stripes.length - 1 ? h - band * i : band;
    cv.fill(x, y + band * i, w, bh, stripes[i]!);
  }
  cv.fill(x - 3, y - 8, 3, h + 8, INK); // pole
  cv.disc(x - 2, y - 10, 3, GOLD); // finial
  if (star) {
    const sx = x + Math.floor(w * 0.24);
    const sy = y + Math.floor(h * 0.3);
    cv.disc(sx, sy, 4, GOLD);
  }
}

// The Great Hall of the People, Beijing: pediment, columns, steps, red carpet.
function greatHall(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // Sky handled by the caller; the hall sits on a stone base.
  cv.fill(x, y + h - 26, w, 26, [196, 188, 168]); // base
  cv.fill(x, y + h - 34, w, 8, [214, 206, 188]); // step
  // Main block.
  cv.fill(x + 8, y + 34, w - 16, h - 60, [232, 222, 200]);
  // Pediment.
  cv.tri(x + 8, y + 34, x + w - 8, y + 34, x + w / 2, y + 2, RED);
  cv.disc(x + w / 2, y + 16, 7, GOLD);
  // Columns.
  const cols = 7;
  const gap = (w - 16) / cols;
  for (let i = 0; i < cols; i++) {
    const cx = x + 8 + Math.floor(gap * i + gap / 2) - 5;
    cv.fill(cx, y + 40, 10, h - 74, WHITE);
    cv.fill(cx - 2, y + 40, 14, 4, GOLD);
    cv.fill(cx - 2, y + h - 40, 14, 4, GOLD);
  }
  // Red carpet down the steps.
  cv.fill(x + w / 2 - 26, y + h - 34, 52, 34, RED);
  cv.fill(x + w / 2 - 26, y + h - 34, 52, 3, GOLD);
}

// US Capitol dome in silhouette, for the Epstein-files panel.
function capitol(cv: Canvas, x: number, y: number, w: number, h: number): void {
  const navy: RGB = NAVY;
  cv.fill(x, y + h - 10, w, 10, navy); // base
  const cx = x + w / 2;
  // Dome: stacked discs narrowing upward.
  const steps: [number, number][] = [
    [0.5, 0.52],
    [0.44, 0.4],
    [0.36, 0.3],
    [0.26, 0.2],
    [0.16, 0.12],
  ];
  for (let i = 0; i < steps.length; i++) {
    const [fw, fy] = steps[i]!;
    const dw = Math.floor(w * fw);
    const dy = Math.floor(h * fy);
    cv.fill(cx - dw / 2, y + h - 12 - dy, dw, 12, navy);
  }
  // Lantern and flag.
  cv.fill(cx - 3, y + 2, 6, 12, navy);
  cv.fill(cx + 3, y + 2, 16, 8, RED);
  cv.fill(cx + 3, y + 2, 16, 3, WHITE);
  // Columns under the dome.
  for (let i = 0; i < 5; i++) {
    cv.fill(x + 8 + i * Math.floor((w - 16) / 5), y + h - 34, 5, 22, navy);
  }
}

// A shield with a star: air defence, for the Ukraine panel.
function shield(cv: Canvas, x: number, y: number, w: number, h: number): void {
  const top = y;
  const mid = y + Math.floor(h * 0.55);
  const bot = y + h;
  const cx = x + w / 2;
  for (let yy = top; yy <= bot; yy++) {
    const t = yy <= mid ? 0 : (yy - mid) / (bot - mid);
    const half = Math.floor((w / 2) * (1 - t * 0.85));
    cv.fill(cx - half, yy, half * 2, 1, NAVY);
  }
  // Inner shield in gold outline (drawn as a smaller shield in paper colour).
  const iw = Math.floor(w * 0.62);
  const ih = Math.floor(h * 0.66);
  const ix = x + Math.floor((w - iw) / 2);
  const iy = y + Math.floor(h * 0.14);
  for (let yy = iy; yy <= iy + ih; yy++) {
    const t = yy <= iy + ih * 0.55 ? 0 : (yy - (iy + ih * 0.55)) / (ih * 0.45);
    const half = Math.floor((iw / 2) * (1 - t * 0.85));
    cv.fill(ix + iw / 2 - half, yy, half * 2, 1, GOLD);
  }
  // Star in the middle.
  const sx = cx;
  const sy = y + Math.floor(h * 0.38);
  cv.disc(sx, sy, 7, NAVY);
  cv.disc(sx, sy, 3, WHITE);
}

// A striped aid crate / flag bars for the Syria panel.
function aidBars(cv: Canvas, x: number, y: number, w: number, h: number): void {
  const stripes: RGB[] = [
    [206, 17, 38],
    [255, 255, 255],
    [0, 122, 61],
  ];
  const band = Math.floor(h / 3);
  for (let i = 0; i < 3; i++) {
    cv.fill(x, y + band * i, w, i === 2 ? h - band * 2 : band, stripes[i]!);
  }
  // Two red stars on the white band.
  cv.disc(x + Math.floor(w * 0.32), y + band + Math.floor(band / 2), 5, [206, 17, 38]);
  cv.disc(x + Math.floor(w * 0.68), y + band + Math.floor(band / 2), 5, [206, 17, 38]);
  cv.fill(x, y, w, 3, INK);
  cv.fill(x, y + h - 3, w, 3, INK);
}

// A closed border barrier for the Estonia panel.
function barrier(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // Estonian tricolour above the barrier.
  const tri: RGB[] = [
    [0, 114, 206],
    [0, 0, 0],
    [255, 255, 255],
  ];
  const band = Math.floor(h * 0.22);
  for (let i = 0; i < 3; i++) cv.fill(x, y + band * i, w, band, tri[i]!);
  // Posts and the red-white striped bar.
  const by = y + Math.floor(h * 0.66);
  cv.fill(x + 4, by - 18, 8, 34, INK);
  cv.fill(x + w - 12, by - 18, 8, 34, INK);
  for (let i = 0; i < 8; i++) {
    cv.fill(x + 10 + i * Math.floor((w - 20) / 8), by - 8, Math.floor((w - 20) / 8), 10, i % 2 === 0 ? RED : WHITE);
  }
  cv.fill(x + 10, by - 10, w - 20, 2, INK);
  cv.fill(x + 10, by + 2, w - 20, 2, INK);
}

// A small armoured train, for the lead illustration.
function train(cv: Canvas, x: number, y: number, w: number, h: number): void {
  const body: RGB = [38, 52, 74];
  cv.fill(x, y, w, h, body);
  cv.fill(x, y, w, 6, GOLD);
  const cars = 3;
  const cw = Math.floor(w / cars);
  for (let i = 0; i < cars; i++) {
    const wx = x + i * cw + 10;
    cv.fill(wx, y + 12, cw - 20, 14, SKY);
    cv.fill(wx, y + 12, cw - 20, 3, WHITE);
  }
  // Wheels.
  for (let i = 0; i < 6; i++) {
    cv.disc(x + 16 + i * Math.floor((w - 32) / 5), y + h + 4, 6, INK);
    cv.disc(x + 16 + i * Math.floor((w - 32) / 5), y + h + 4, 2, [150, 150, 150]);
  }
  // Rail.
  cv.fill(x - 8, y + h + 11, w + 16, 3, INK);
}

// ---------------------------------------------------------------------------
// The front page itself.
// ---------------------------------------------------------------------------
function drawPage(): Canvas {
  const cv = new Canvas(W, H, PAPER);

  // Outer double rule.
  cv.fill(10, 10, W - 20, 3, INK);
  cv.fill(10, H - 13, W - 20, 3, INK);
  cv.fill(10, 10, 3, H - 20, INK);
  cv.fill(W - 13, 10, 3, H - 20, INK);
  cv.fill(18, 18, W - 36, 1, INK);
  cv.fill(18, H - 19, W - 36, 1, INK);

  // ---- Masthead ------------------------------------------------------------
  cv.textCentered(W / 2, 34, 'THE WORLD IN ONE IMAGE', 2, RED);
  cv.textCentered(W / 2, 56, 'THURSDAY 3 DECEMBER 2026', 5, INK);
  cv.textCentered(W / 2, 106, 'Five stories that defined the day - from Beijing to Washington', 2, INK_SOFT);
  // Thick rule under the masthead, with a gold pinstripe.
  cv.fill(28, 128, W - 56, 4, INK);
  cv.fill(28, 134, W - 56, 2, GOLD);

  // ---- Lead story: Kim heads home ------------------------------------------
  const LX = 28;
  const LY = 148;
  const LW = 968;
  const LH = 316;
  cv.fill(LX, LY, LW, LH, PANEL);
  cv.fill(LX, LY, LW, 2, INK);
  cv.fill(LX, LY + LH - 2, LW, 2, INK);

  // Illustration: sky, Great Hall, flags, train.
  const IX = LX + 14;
  const IY = LY + 14;
  const IW = 430;
  const IH = LH - 28;
  cv.vband(IX, IY, IW, IH, SKY, [226, 238, 240]);
  cv.disc(IX + 66, IY + 52, 30, [250, 214, 120]); // winter sun
  cv.disc(IX + 66, IY + 52, 30, [250, 214, 120]);
  greatHall(cv, IX + 40, IY + 78, IW - 80, IH - 118);
  // Two flags flanking the hall.
  flag(cv, IX + 30, IY + 96, 44, 30, [[206, 17, 38]], true);
  flag(cv, IX + IW - 74, IY + 96, 44, 30, [[0, 74, 173], [255, 255, 255], [237, 28, 36]], false);
  // The armoured train along the bottom.
  train(cv, IX + 24, IY + IH - 58, IW - 48, 34);
  // Caption under the picture.
  cv.text(IX, IY + IH - 8, 'Beijing: the Great Hall, the flags, the train home.', 1, INK_SOFT);

  // Lead text, right of the picture.
  const TX = LX + 470;
  const TW = LW - 470 - 18;
  cv.text(TX, LY + 22, 'BEIJING  -  LEAD STORY', 2, RED);
  cv.fill(TX, LY + 44, TW, 2, RED);
  cv.text(TX, LY + 58, 'KIM HEADS HOME', 5, INK);
  cv.text(TX, LY + 100, 'AFTER STATE VISIT', 4, INK);
  cv.paragraph(
    TX,
    LY + 142,
    "North Korea's leader Kim Jong Un left Beijing after the first state visit to China by a North Korean leader in 44 years. Xi Jinping pledged closer economic ties and closer cooperation.",
    2,
    INK,
    38,
    26,
  );
  cv.paragraph(
    TX,
    LY + 268,
    'Kim arrived by armoured train on Tuesday and left on Thursday morning.',
    2,
    INK_SOFT,
    40,
    24,
  );

  // ---- Two rows of two stories ---------------------------------------------
  const rows: {
    kicker: string;
    headline: string;
    body: string;
    draw: (cv: Canvas, x: number, y: number, w: number, h: number) => void;
  }[] = [
    {
      kicker: 'WASHINGTON',
      headline: 'SENATE PASSES EPSTEIN FILES BILL',
      body: 'The Senate passed a bill forcing release of the Epstein files and sent it to President Trump.',
      draw: (c, x, y, w, h) => capitol(c, x, y, w, h),
    },
    {
      kicker: 'KYIV',
      headline: 'UKRAINE PLEADS FOR PATRIOT MISSILES',
      body: 'Kyiv appealed for more air defences as 60 Patriot interceptors await Pentagon approval.',
      draw: (c, x, y, w, h) => shield(c, x, y, w, h),
    },
    {
      kicker: 'DAMASCUS - WASHINGTON',
      headline: 'TRUMP AUTHORISES MILITARY AID TO SYRIA',
      body: 'Trump authorised US military aid to Syria, a first for the new government in Damascus.',
      draw: (c, x, y, w, h) => aidBars(c, x, y, w, h),
    },
    {
      kicker: 'TALLINN',
      headline: 'ESTONIA SHUTS BORDER WITH RUSSIA',
      body: 'Estonia closed its border with Russia indefinitely, citing fears over sabotage plots.',
      draw: (c, x, y, w, h) => barrier(c, x, y, w, h),
    },
  ];

  const PW = 474;
  const PH = 232;
  const PY = [480, 728];
  const PX = [28, 522];
  for (let i = 0; i < 4; i++) {
    const s = rows[i]!;
    const x = PX[i % 2]!;
    const y = PY[(i / 2) | 0]!;
    cv.fill(x, y, PW, PH, PANEL);
    cv.fill(x, y, PW, 2, INK);
    cv.fill(x, y + PH - 2, PW, 2, INK);
    cv.fill(x, y, 2, PH, INK);
    cv.fill(x + PW - 2, y, 2, PH, INK);

    // Emblem on the left, text on the right.
    const EX = x + 16;
    const EY = y + 52;
    const EW = 118;
    const EH = 120;
    cv.fill(EX - 6, EY - 6, EW + 12, EH + 12, PAPER_DARK);
    s.draw(cv, EX, EY, EW, EH);

    const tx = x + 158;
    const tw = PW - 158 - 16;
    cv.text(tx, y + 16, s.kicker, 2, RED);
    cv.fill(tx, y + 38, tw, 2, RED);
    // Headline, wrapped at scale 3 (18 px per char; 300 px fits 16 chars).
    const headLines = cv.wrap(s.headline, 16);
    let hy = y + 52;
    for (const line of headLines) {
      cv.text(tx, hy, line, 3, INK);
      hy += 30;
    }
    cv.paragraph(tx, hy + 6, s.body, 2, INK_SOFT, 24, 22);
  }

  // ---- Footer ----------------------------------------------------------------
  cv.fill(28, 972, W - 56, 2, INK);
  cv.textCentered(W / 2, 982, 'ALSO TODAY: India and New Zealand draw the second Test', 2, INK);
  cv.textCentered(
    W / 2,
    998,
    'All stories first reported on Thursday 3 December 2026. Drawn from the news - no photographs used.',
    1,
    INK_SOFT,
  );

  return cv;
}

// ---------------------------------------------------------------------------
// Entry point: draw, encode, write. Only $MAKEFUN_OUTPUT_DIR is written.
// ---------------------------------------------------------------------------
function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const cv = drawPage();
  const png = encodePNG(cv);
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'entry.png');
  writeFileSync(outPath, png);

  // Local gate preview: the same limits the sealed gate applies.
  const lines: string[] = [];
  if (png.length > 1048576) lines.push(`picture cap: entry.png is ${png.length.toLocaleString('en-US')} bytes (max 1,048,576)`);
  if (cv.w > 1024 || cv.h > 1024) lines.push(`picture cap: entry.png is ${cv.w}x${cv.h} pixels (max 1024x1024)`);
  if (lines.length > 0) {
    for (const line of lines) console.error(line);
    process.exitCode = 1;
  } else {
    console.log(`wrote ${outPath} (${png.length.toLocaleString('en-US')} bytes, ${cv.w}x${cv.h})`);
  }
}

main();
