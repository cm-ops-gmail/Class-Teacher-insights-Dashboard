/** Stat cards that sit over the full-screen scenes. Coordinates are video pixels (1920 x 1080). */
import { at, Ctx, disc, glow, inOut, outBack, outCubic, rect, seg, setFont, shape, spring, starPath, stroke, TAU, text, vgrad, wrapEven } from './draw';

import type { Cue } from './speech';

export type Icon = 'classes' | 'people' | 'clock' | 'trophy' | 'star' | 'book' | 'facebook' | 'app' | 'calendar' | 'heart';
export type Tone = 'red' | 'blue' | 'green' | 'purple' | 'orange';
export type StatCard = {
  icon: Icon;
  tone: Tone;
  label: string;
  /** Counts up to this number... */
  value?: number;
  format?: (n: number) => string;
  /** ...or shows this text. */
  words?: string;
  unit?: string;
  /** Fills a progress bar, 0..1. */
  bar?: number;
};
export type CardSet = { x: number; hero?: StatCard; small?: StatCard[]; praise?: string };

const TONES: Record<Tone, [string, string, string]> = {
  red: ['#ff5a63', '#d3202f', '#ffe9ea'],
  blue: ['#4c9bff', '#1f56c9', '#e6f1ff'],
  green: ['#35c98a', '#138454', '#e2faee'],
  purple: ['#a56bff', '#6a2fc4', '#f2eaff'],
  orange: ['#ffb43c', '#e5780f', '#fff2dc'],
};
export const CARD_WIDTH = 660;
const GAP = 22;

const drawIcon = (ctx: Ctx, icon: Icon, r: number, t: number) => {
  const w = '#fff';
  const line = (pts: [number, number][], width = 0.13) => stroke(ctx, pts.map(([x, y]) => [x * r, y * r]), width * r, w);
  if (icon === 'classes') {
    rect(ctx, -0.55 * r, -0.45 * r, 1.1 * r, 0.72 * r, 0.1 * r, w, 0);
    line([[0, 0.27], [0, 0.5]]);
    line([[-0.3, 0.55], [0.3, 0.55]]);
    shape(ctx, '#e23a3f', () => {
      ctx.moveTo(-0.14 * r, -0.28 * r);
      ctx.lineTo(0.22 * r, -0.09 * r);
      ctx.lineTo(-0.14 * r, 0.1 * r);
      ctx.closePath();
    }, 0);
  } else if (icon === 'people') {
    [[-0.36, 0.02, 0.8], [0.36, 0.02, 0.8], [0, -0.08, 1]].forEach(([x, y, k]) => {
      disc(ctx, x * r, (y - 0.2) * r, 0.2 * k * r, w);
      shape(ctx, w, () => ctx.ellipse(x * r, (y + 0.44) * r, 0.31 * k * r, 0.36 * k * r, 0, Math.PI, 0), 0);
    });
  } else if (icon === 'clock') {
    disc(ctx, 0, 0, 0.56 * r, w);
    const c = '#6a2fc4';
    stroke(ctx, [[0, 0], [0, -0.36 * r]], 0.1 * r, c);
    stroke(ctx, [[0, 0], [Math.cos(t * 1.6) * 0.32 * r, Math.sin(t * 1.6) * 0.32 * r]], 0.08 * r, c);
  } else if (icon === 'trophy') {
    [-1, 1].forEach(d => {
      ctx.beginPath();
      ctx.arc(d * 0.38 * r, -0.26 * r, 0.17 * r, 0, TAU);
      ctx.strokeStyle = w;
      ctx.lineWidth = 0.1 * r;
      ctx.stroke();
    });
    shape(ctx, w, () => {
      ctx.moveTo(-0.38 * r, -0.52 * r);
      ctx.lineTo(0.38 * r, -0.52 * r);
      ctx.quadraticCurveTo(0.36 * r, 0.14 * r, 0, 0.16 * r);
      ctx.quadraticCurveTo(-0.36 * r, 0.14 * r, -0.38 * r, -0.52 * r);
    }, 0);
    line([[0, 0.1], [0, 0.42]]);
    line([[-0.26, 0.5], [0.26, 0.5]], 0.16);
  } else if (icon === 'star') {
    shape(ctx, w, () => starPath(ctx, 0, 0.03 * r, 0.64 * r), 0);
  } else if (icon === 'book') {
    [-1, 1].forEach(d =>
      shape(ctx, w, () => {
        ctx.moveTo(d * 0.04 * r, -0.34 * r);
        ctx.quadraticCurveTo(d * 0.32 * r, -0.54 * r, d * 0.62 * r, -0.38 * r);
        ctx.lineTo(d * 0.62 * r, 0.36 * r);
        ctx.quadraticCurveTo(d * 0.32 * r, 0.22 * r, d * 0.04 * r, 0.44 * r);
        ctx.closePath();
      }, 0)
    );
  } else if (icon === 'facebook') {
    ctx.font = `800 ${1.25 * r}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = w;
    ctx.fillText('f', 0, 0.08 * r);
  } else if (icon === 'app') {
    rect(ctx, -0.32 * r, -0.58 * r, 0.64 * r, 1.16 * r, 0.12 * r, w, 0);
    rect(ctx, -0.23 * r, -0.43 * r, 0.46 * r, 0.76 * r, 0.04 * r, '#138454', 0);
    disc(ctx, 0, 0.45 * r, 0.06 * r, '#138454');
  } else if (icon === 'calendar') {
    rect(ctx, -0.5 * r, -0.4 * r, r, 0.92 * r, 0.1 * r, w, 0);
    ctx.fillStyle = '#e5780f';
    ctx.fillRect(-0.5 * r, -0.2 * r, r, 0.09 * r);
    [-0.25, 0.25].forEach(x => line([[x, -0.56], [x, -0.34]]));
    [-0.25, 0, 0.25].forEach(x => [0.08, 0.3].forEach(y => disc(ctx, x * r, y * r, 0.06 * r, '#e5780f')));
  } else {
    shape(ctx, w, () => {
      ctx.moveTo(0, 0.5 * r);
      ctx.bezierCurveTo(-0.95 * r, -0.1 * r, -0.5 * r, -0.75 * r, 0, -0.25 * r);
      ctx.bezierCurveTo(0.5 * r, -0.75 * r, 0.95 * r, -0.1 * r, 0, 0.5 * r);
    }, 0);
  }
};

/** Largest size, up to `size`, at which the text fits in `max`. */
const fit = (ctx: Ctx, str: string, size: number, max: number, weight = 800) => {
  setFont(ctx, size, weight);
  return Math.min(size, (size * max) / Math.max(1, ctx.measureText(str).width));
};

const drawCard = (ctx: Ctx, card: StatCard, x: number, y: number, w: number, h: number, t: number, start: number, big: boolean, lit: number) => {
  const p = seg(t, start, 0.75);
  if (p <= 0) return;
  const [light, dark, pale] = TONES[card.tone];
  const flip = outBack(p);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 + (1 - outCubic(p)) * 130 + Math.sin(t * 1.5 + x + y) * 4);
  ctx.rotate((1 - flip) * -0.12);
  // Turns over like a real card as it arrives.
  ctx.scale(Math.max(0.03, Math.abs(Math.cos((1 - outCubic(p)) * Math.PI * 0.5))), Math.max(0.2, flip));
  // Swells and glows while the narrator reads it out.
  ctx.scale(1 + lit * 0.05, 1 + lit * 0.05);
  ctx.translate(-w / 2, -h / 2);
  const radius = big ? 44 : 34;
  if (lit > 0) {
    ctx.save();
    ctx.globalAlpha *= lit;
    rect(ctx, -20, -20, w + 40, h + 40, radius + 18, 'rgba(255,226,122,0.4)', 0);
    rect(ctx, -9, -9, w + 18, h + 18, radius + 8, '#ffe27a', 0);
    ctx.restore();
  }
  rect(ctx, 6, 16, w, h, radius, 'rgba(15,8,35,0.38)', 0);
  rect(ctx, 0, 0, w, h, radius, vgrad(ctx, 0, h, light, dark), 0);
  rect(ctx, 8, 8, w - 16, h - 16, radius - 8, vgrad(ctx, 0, h, '#ffffff', pale), 0);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, radius - 8);
  ctx.clip();
  ctx.globalAlpha = 0.1;
  disc(ctx, w - 20, h + 10, h * 0.62, dark);
  disc(ctx, w - 130, h + 60, h * 0.42, light);
  ctx.globalAlpha = 1;
  // A gleam runs across once the card lands, then again now and then.
  const shine = ((t - start - 0.5) % 3.6) / 0.9;
  if (shine > 0 && shine < 1) {
    shape(ctx, 'rgba(255,255,255,0.6)', () => {
      const sx = -120 + shine * (w + 240);
      ctx.moveTo(sx, -10);
      ctx.lineTo(sx + 60, -10);
      ctx.lineTo(sx - 40, h + 10);
      ctx.lineTo(sx - 100, h + 10);
    }, 0);
  }
  ctx.restore();

  const r = big ? 58 : 36;
  const iconX = big ? 92 : 58;
  const iconY = big ? 90 : 56;
  at(ctx, iconX, iconY, spring(seg(t, start + 0.35, 0.8)), 0, () => {
    disc(ctx, 0, 0, r, vgrad(ctx, -r, r, light, dark));
    drawIcon(ctx, card.icon, r, t);
  });
  const labelX = iconX + r + (big ? 26 : 16);
  const labelMax = w - labelX - 30;
  text(ctx, card.label, labelX, iconY + 4, fit(ctx, card.label, big ? 52 : 36, labelMax), '#3b3358', { align: 'left' });

  const grow = outCubic(seg(t, start + 0.45, 1.5));
  const main = card.words ?? (card.format ?? String)((card.value ?? 0) * grow);
  const full = card.words ?? (card.format ?? String)(card.value ?? 0);
  if (card.words) {
    let size = big ? 72 : 40;
    setFont(ctx, size);
    let lines = wrapEven(ctx, main, w - 64);
    while (lines.length > 2 && size > 26) {
      size -= 2;
      setFont(ctx, size);
      lines = wrapEven(ctx, main, w - 64);
    }
    lines = lines.slice(0, 2);
    const mid = iconY + r + (h - iconY - r - 14) / 2 + 2;
    lines.forEach((l, i) => text(ctx, l, w / 2, mid + (i - (lines.length - 1) / 2) * size * 1.12, size, dark, { max: w - 56 }));
  } else {
    const base = big ? 138 : 74;
    const unitSize = big ? 62 : 36;
    setFont(ctx, unitSize);
    const unitW = card.unit ? ctx.measureText(card.unit).width + (big ? 22 : 12) : 0;
    const size = fit(ctx, full, base, w - 70 - unitW);
    setFont(ctx, size);
    const numW = ctx.measureText(full).width;
    const left = (w - numW - unitW) / 2;
    const cy = big ? (card.bar === undefined ? 238 : 218) : 144;
    const pop = 1 + Math.sin(seg(t, start + 1.7, 0.35) * Math.PI) * 0.09;
    if (big) glow(ctx, w / 2, cy, 240, light, 0.16);
    at(ctx, left + numW / 2, cy, pop, 0, () => text(ctx, main, 0, 0, size, vgrad(ctx, -size / 2, size / 2, light, dark)));
    if (card.unit) text(ctx, card.unit, left + numW + (big ? 22 : 12), cy + size * 0.12, unitSize, '#3b3358', { align: 'left' });
  }
  if (card.bar !== undefined) {
    const b = Math.max(0.04, Math.min(1, card.bar)) * inOut(seg(t, start + 0.9, 1.2));
    rect(ctx, 44, h - 52, w - 88, 20, 10, 'rgba(60,40,100,0.13)', 0);
    if (b > 0.03) rect(ctx, 44, h - 52, (w - 88) * b, 20, 10, light, 0);
  }
  ctx.restore();
};

const drawPraise = (ctx: Ctx, str: string, x: number, y: number, w: number, t: number, start: number) => {
  const p = seg(t, start, 0.7);
  if (p <= 0) return;
  at(ctx, x + w / 2, y + 52, spring(p), Math.sin(t * 1.7) * 0.008, () => {
    const size = fit(ctx, str, 50, w - 170);
    rect(ctx, -w / 2 + 4, -40, w, 104, 52, 'rgba(15,8,35,0.38)', 0);
    rect(ctx, -w / 2, -52, w, 104, 52, vgrad(ctx, -52, 52, '#ffe27a', '#ffb21f'), 0);
    shape(ctx, 'rgba(0,0,0,0)', () => ctx.roundRect(-w / 2 + 6, -46, w - 12, 92, 46), 4, '#fff');
    text(ctx, str, 0, 3, size, '#5a2308');
    [-1, 1].forEach(d => at(ctx, d * (w / 2 - 44), 0, 1 + Math.sin(t * 5 + d) * 0.12, t * d * 0.6, () => shape(ctx, '#fff', () => starPath(ctx, 0, 0, 25), 3, '#d9780f')));
  });
};

/** Everything is laid out at `CARD_WIDTH` and drawn slightly larger. */
const ZOOM = 1.03;

/** One large card, a row or grid of small ones, and a line of praise. `cues` say when each card is read out. */
export const drawCards = (ctx: Ctx, set: CardSet, t: number, cues: Cue[], voiceAt: number) => {
  const small = set.small ?? [];
  const rows = Math.ceil(small.length / 2);
  const heroH = 330;
  const smallH = 200;
  const praiseH = 104;
  const height = (set.hero ? heroH : 0) + rows * smallH + (set.praise ? praiseH : 0) + GAP * (Number(!!set.hero) + rows + Number(!!set.praise) - 1);
  const first = set.hero ? 1 : 0;
  const lit = (card: number) =>
    cues.reduce((most, c) => (c.card === card ? Math.max(most, inOut(seg(t, voiceAt + c.from, 0.35)) - inOut(seg(t, voiceAt + c.to, 0.45))) : most), 0);
  ctx.save();
  ctx.translate(set.x + CARD_WIDTH / 2, 540);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-CARD_WIDTH / 2, -height / 2);
  let y = 0;
  let start = 0.75;
  if (set.hero) {
    drawCard(ctx, set.hero, 0, y, CARD_WIDTH, heroH, t, start, true, lit(0));
    y += heroH + GAP;
    start += 0.75;
  }
  small.forEach((card, i) => {
    const alone = small.length % 2 === 1 && i === small.length - 1;
    const w = alone ? CARD_WIDTH : (CARD_WIDTH - GAP) / 2;
    drawCard(ctx, card, alone ? 0 : (i % 2) * (w + GAP), y + Math.floor(i / 2) * (smallH + GAP), w, smallH, t, start + i * 0.28, false, lit(first + i));
  });
  y += rows * (smallH + GAP);
  if (set.praise) drawPraise(ctx, set.praise, 0, y, CARD_WIDTH, t, start + small.length * 0.28 + 0.5);
  ctx.restore();
};

/** Captions for the narration, one sentence at a time. */
export const drawCaption = (ctx: Ctx, str: string, t: number, seconds: number, width: number) => {
  const parts = str.match(/[^।!?]+[।!?]*/g)?.map(s => s.trim()).filter(Boolean) ?? [str];
  const total = parts.reduce((n, p) => n + p.length, 0);
  let from = 0;
  for (const [i, part] of parts.entries()) {
    const to = from + (part.length / total) * seconds;
    const last = i === parts.length - 1;
    if (t >= from && t < to + (last ? 0.9 : 0)) {
      const p = seg(t, from, 0.2);
      const size = fit(ctx, part, 52, 1560);
      setFont(ctx, size);
      const w = ctx.measureText(part).width + 84;
      ctx.save();
      ctx.globalAlpha *= p * (last ? 1 - seg(t, to + 0.6, 0.3) : 1);
      ctx.translate(width / 2, 1000 + (1 - outCubic(p)) * 18);
      rect(ctx, -w / 2, -45, w, 90, 26, 'rgba(12,10,32,0.82)', 0);
      text(ctx, part, 0, 3, size, '#fff');
      ctx.restore();
      return;
    }
    from = to;
  }
};
