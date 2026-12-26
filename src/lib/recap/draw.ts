/** Shared drawing helpers for the recap video: timing, ink-outlined shapes, text and scenery. */

export type Ctx = CanvasRenderingContext2D;
export type Fill = string | CanvasGradient;

export const TAU = Math.PI * 2;
export const INK = '#2b1a14';
export const FONT = '"Baloo Da 2", "Hind Siliguri", "Noto Sans Bengali", system-ui, sans-serif';

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** Progress 0..1 of a move that begins at `start` and lasts `length` seconds. */
export const seg = (t: number, start: number, length: number) => clamp((t - start) / length);
export const outCubic = (p: number) => 1 - Math.pow(1 - p, 3);
export const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
export const outBack = (p: number) => (p <= 0 ? 0 : 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2));
export const spring = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.cos(p * 13) * Math.pow(1 - p, 2.4));
/** Repeatable pseudo-random number in 0..1. */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

export const makeCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
};

export const vgrad = (ctx: Ctx, y0: number, y1: number, ...colors: string[]) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  colors.forEach((c, i) => g.addColorStop(i / Math.max(1, colors.length - 1), c));
  return g;
};
export const hgrad = (ctx: Ctx, x0: number, x1: number, ...colors: string[]) => {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  colors.forEach((c, i) => g.addColorStop(i / Math.max(1, colors.length - 1), c));
  return g;
};
export const glow = (ctx: Ctx, x: number, y: number, r: number, color: string, strength = 1) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha *= strength;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
};

/** Fill a path and give it the hand-inked outline used across the scenes. */
export const shape = (ctx: Ctx, fill: Fill, path: () => void, ink = 5, inkColor: Fill = INK) => {
  ctx.beginPath();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  if (ink > 0) {
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
};
export const rect = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], fill: Fill, ink = 5) =>
  shape(ctx, fill, () => ctx.roundRect(x, y, w, h, r), ink);
export const disc = (ctx: Ctx, x: number, y: number, r: number, fill: Fill, ink = 0) =>
  shape(ctx, fill, () => ctx.arc(x, y, Math.max(0, r), 0, TAU), ink);
export const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: Fill, ink = 0, rot = 0) =>
  shape(ctx, fill, () => ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU), ink);
export const stroke = (ctx: Ctx, points: [number, number][], width: number, color: Fill) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
};
export const starPath = (ctx: Ctx, x: number, y: number, r: number, inner = 0.5) => {
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * inner : r;
    if (i) ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    else ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
};
/** Run `draw` moved to (x, y), scaled and rotated. */
export const at = (ctx: Ctx, x: number, y: number, scale: number, rot: number, draw: () => void) => {
  if (scale <= 0.001) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
};

// ---------- text ----------
export const setFont = (ctx: Ctx, size: number, weight = 800) => {
  ctx.font = `${weight} ${size}px ${FONT}`;
};
type TextOptions = { align?: CanvasTextAlign; weight?: number; max?: number; outline?: string; outlineWidth?: number };
export const text = (ctx: Ctx, str: string, x: number, y: number, size: number, fill: Fill, o: TextOptions = {}) => {
  const weight = o.weight ?? 800;
  setFont(ctx, size, weight);
  if (o.max) {
    const w = ctx.measureText(str).width;
    if (w > o.max) setFont(ctx, (size * o.max) / w, weight);
  }
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'middle';
  if (o.outline) {
    ctx.strokeStyle = o.outline;
    ctx.lineWidth = o.outlineWidth ?? size * 0.2;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
};
/** Break into lines at spaces only, so Bangla letters stay joined. */
export const wrap = (ctx: Ctx, str: string, max: number) => {
  const lines: string[] = [];
  str.split(/\s+/).filter(Boolean).forEach(word => {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  });
  return lines;
};
/** Like `wrap`, but with lines of similar length, so no word is left alone at the end. */
export const wrapEven = (ctx: Ctx, str: string, max: number) => {
  let best = wrap(ctx, str, max);
  for (let w = max - 30; w > max * 0.45; w -= 30) {
    const next = wrap(ctx, str, w);
    if (next.length > best.length) break;
    best = next;
  }
  return best;
};
/** Shorten to fit, for long course names. */
export const ellipsis = (ctx: Ctx, str: string, max: number) => {
  if (ctx.measureText(str).width <= max) return str;
  // Cut between whole letters, so a Bangla conjunct is never split.
  const letters = Array.from(new Intl.Segmenter('bn').segment(str), s => s.segment);
  while (letters.length > 1 && ctx.measureText(`${letters.join('').trimEnd()}…`).width > max) letters.pop();
  return `${letters.join('').trimEnd()}…`;
};

// ---------- scenery (heavy: draw once into a layer, not every frame) ----------
type Palette = [string, string, string];
export const LEAF: Palette = ['#1f5a34', '#3c8a3f', '#86c04a'];
export const LEAF_DARK: Palette = ['#123528', '#1f5238', '#3b7a48'];

/** A bushy crown built from many leaf dabs, lit from the upper left. */
export const foliage = (ctx: Ctx, x: number, y: number, rx: number, ry: number, seed: number, [dark, mid, light]: Palette) => {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    disc(ctx, x + Math.cos(a) * rx * 0.78, y + Math.sin(a) * ry * 0.74, Math.min(rx, ry) * (0.26 + rnd(seed + i) * 0.12), '#0f2c1d');
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    disc(ctx, x + Math.cos(a) * rx * 0.76, y + Math.sin(a) * ry * 0.72, Math.min(rx, ry) * (0.23 + rnd(seed + i) * 0.12), dark);
  }
  oval(ctx, x, y, rx * 0.85, ry * 0.8, dark);
  [mid, light].forEach((color, pass) => {
    for (let i = 0; i < 150; i++) {
      const a = rnd(seed + i * 3 + pass * 900) * TAU;
      const d = Math.sqrt(rnd(seed + i * 5 + pass * 700));
      const px = x + Math.cos(a) * d * rx * (pass ? 0.68 : 0.88) - (pass ? rx * 0.16 : 0);
      const py = y + Math.sin(a) * d * ry * (pass ? 0.6 : 0.82) - (pass ? ry * 0.22 : ry * 0.06);
      ctx.globalAlpha = pass ? 0.75 : 0.85;
      oval(ctx, px, py, rx * (0.05 + rnd(seed + i) * 0.05), rx * 0.035, color, 0, a);
    }
  });
  ctx.globalAlpha = 1;
};
export const tree = (ctx: Ctx, x: number, y: number, s: number, seed: number, palette = LEAF) =>
  at(ctx, x, y, s, 0, () => {
    shape(ctx, hgrad(ctx, -24, 24, '#8a5a35', '#4e2f1c'), () => {
      ctx.moveTo(-26, 6);
      ctx.quadraticCurveTo(-10, -60, -16, -150);
      ctx.lineTo(16, -150);
      ctx.quadraticCurveTo(12, -60, 30, 6);
      ctx.closePath();
    });
    foliage(ctx, 0, -230, 140, 112, seed, palette);
  });
export const palm = (ctx: Ctx, x: number, y: number, s: number, lean: number, seed: number, dark = false) =>
  at(ctx, x, y, s, 0, () => {
    const tipX = lean * 120;
    const tipY = -380;
    const point = (p: number): [number, number] => [tipX * p * p, tipY * p];
    for (let i = 0; i < 20; i++) {
      const [ax, ay] = point(i / 20);
      const w = lerp(24, 13, i / 20);
      rect(ctx, ax - w, ay - 21, w * 2, 23, 5, i % 2 ? '#9b7048' : '#7d5735', 2.5);
    }
    for (let f = 0; f < 11; f++) {
      const a = -Math.PI * 1.1 + (f / 10) * Math.PI * 1.2 + (rnd(seed + f) - 0.5) * 0.2;
      const len = 170 + rnd(seed + f * 7) * 50;
      const spine: [number, number][] = [];
      for (let i = 0; i <= 14; i++) {
        const p = i / 14;
        spine.push([tipX + Math.cos(a) * len * p, tipY + Math.sin(a) * len * p + p * p * 120]);
      }
      spine.forEach(([px, py], i) => {
        if (i < 2) return;
        const l = 58 * Math.sin((i / 15) * Math.PI) + 14;
        [-1, 1].forEach(d => {
          const end: [number, number] = [px + Math.cos(a) * l * 0.5 + d * 6, py + l * (d > 0 ? 0.95 : 0.6)];
          stroke(ctx, [[px, py], end], 8, dark ? '#173a28' : d > 0 ? '#2b6b35' : '#5ea43e');
        });
      });
      stroke(ctx, spine, 5, dark ? '#1f4a30' : '#9ccc58');
    }
    [[-12, 10], [14, 14], [0, 24]].forEach(([dx, dy]) => disc(ctx, tipX + dx, tipY + dy, 14, '#b98a3a', 3));
  });
export const grass = (ctx: Ctx, x0: number, x1: number, y: number, h: number, count: number, seed: number, colors: string[]) => {
  for (let i = 0; i < count; i++) {
    const x = lerp(x0, x1, rnd(seed + i));
    const l = h * (0.5 + rnd(seed + i * 3) * 0.7);
    const base = y + rnd(seed + i * 9) * h * 0.4;
    ctx.beginPath();
    ctx.moveTo(x - 4, base);
    ctx.quadraticCurveTo(x, base - l * 0.6, x + (rnd(seed + i * 5) - 0.5) * l, base - l);
    ctx.quadraticCurveTo(x + 4, base - l * 0.5, x + 5, base);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
  }
};
export const cloud = (ctx: Ctx, x: number, y: number, s: number, seed: number, light = '#ffffff', shade = '#c9dcee') =>
  at(ctx, x, y, s, 0, () => {
    const puffs = Array.from({ length: 9 }, (_, i) => {
      const p = i / 8;
      return [lerp(-130, 130, p), -Math.sin(p * Math.PI) * 48 - rnd(seed + i) * 18, 34 + Math.sin(p * Math.PI) * 36] as const;
    });
    puffs.forEach(([px, py, r]) => disc(ctx, px, py + 10, r, shade));
    rect(ctx, -140, -14, 280, 46, 23, shade, 0);
    puffs.forEach(([px, py, r]) => disc(ctx, px - 5, py, r * 0.88, light));
  });
/** Bamboo-walled village house with a tin roof. */
export const hut = (ctx: Ctx, x: number, y: number, s: number) =>
  at(ctx, x, y, s, 0, () => {
    rect(ctx, -130, -140, 260, 146, 4, '#d9a866');
    for (let i = 0; i < 13; i++) stroke(ctx, [[-120 + i * 20, -136], [-120 + i * 20, 0]], 3, 'rgba(110,66,28,0.45)');
    [-95, -45].forEach(d => stroke(ctx, [[-128, d], [128, d]], 4, 'rgba(110,66,28,0.5)'));
    rect(ctx, -26, -98, 56, 102, 4, '#6e4322');
    rect(ctx, 62, -96, 46, 42, 4, '#4b2f1d');
    shape(ctx, vgrad(ctx, -235, -130, '#c7d3d8', '#8597a1'), () => {
      ctx.moveTo(-166, -126);
      ctx.lineTo(-112, -232);
      ctx.lineTo(112, -232);
      ctx.lineTo(166, -126);
      ctx.closePath();
    });
    for (let i = 1; i < 14; i++) stroke(ctx, [[lerp(-112, 112, i / 14), -230], [lerp(-166, 166, i / 14), -128]], 3, 'rgba(60,80,92,0.45)');
  });
export const books = (ctx: Ctx, x: number, y: number, count: number, seed: number) => {
  const colors = ['#d8433b', '#2f6fc0', '#e9a92c', '#2e8b62', '#7e4aa8'];
  for (let i = 0; i < count; i++) {
    const w = 150 - i * 8 + rnd(seed + i) * 20;
    const bx = x - w / 2 + (rnd(seed + i * 4) - 0.5) * 18;
    rect(ctx, bx, y - (i + 1) * 28, w, 28, 5, colors[(i + seed) % 5], 4);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(bx + 16, y - (i + 1) * 28 + 7, 10, 14);
  }
};
/** Wooden surface with grain. */
export const wood = (ctx: Ctx, x: number, y: number, w: number, h: number, light = '#b9763f', dark = '#7c4823', seed = 1) => {
  rect(ctx, x, y, w, h, 8, vgrad(ctx, y, y + h, light, dark));
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < h / 13; i++) {
    const gy = y + 10 + i * 13;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    for (let k = 1; k <= 8; k++) ctx.lineTo(x + (w * k) / 8, gy + (rnd(seed + i * 11 + k) - 0.5) * 7);
    ctx.strokeStyle = 'rgba(60,28,10,0.2)';
    ctx.lineWidth = 2 + rnd(seed + i) * 2;
    ctx.stroke();
  }
  ctx.restore();
};
export const confetti = (ctx: Ctx, t: number, w: number, h: number, count: number) => {
  if (t <= 0) return;
  const colors = ['#ff2d3f', '#4b5bff', '#ffc93c', '#2ed39a', '#ffffff', '#ff8ac2'];
  for (let i = 0; i < count; i++) {
    const raw = -40 - rnd(i) * h * 0.9 + t * (190 + rnd(i + 200) * 200);
    const y = raw > h + 40 ? ((raw + 40) % (h + 80)) - 40 : raw;
    ctx.save();
    ctx.translate(rnd(i + 400) * w + Math.sin(t * 2 + i) * 30, y);
    ctx.rotate(t * (2 + rnd(i + 9) * 4) + i);
    ctx.scale(1, Math.cos(t * 5 + i));
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-9, -6, 18, 12);
    ctx.restore();
  }
};
