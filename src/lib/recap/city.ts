/** City scenery: skylines, apartment blocks, the metro and street traffic. */
import { at, Ctx, disc, foliage, glow, INK, rect, rnd, shape, stroke, vgrad } from './draw';

/** Distant towers in one flat colour, with lit windows if given. */
export const skyline = (c: Ctx, base: number, low: number, high: number, seed: number, color: string, lights?: string) => {
  for (let i = 0; i < 40; i++) {
    const w = 46 + rnd(seed + i) * 52;
    const h = low + rnd(seed + i * 3) * (high - low);
    const x = -800 + i * 66;
    c.fillStyle = color;
    c.fillRect(x, base - h, w, h + 260);
    const top = rnd(seed + i * 7);
    if (top > 0.72) c.fillRect(x + w * 0.44, base - h - 38, 5, 40);
    else if (top > 0.45) c.fillRect(x + w * 0.2, base - h - 16, w * 0.5, 18);
    if (!lights) continue;
    c.fillStyle = lights;
    for (let a = 0; a < Math.floor(w / 17) - 1; a++)
      for (let b = 0; b < Math.floor(h / 21); b++) if (rnd(seed + i * 31 + a * 7 + b * 13) > 0.52) c.fillRect(x + 9 + a * 17, base - h + 11 + b * 21, 8, 11);
  }
};

const WALLS = ['#f2c9a0', '#e9a58c', '#a9cfd6', '#f3dd9c', '#c9b8dd', '#b9d6a8'];
export type Window = { x: number; y: number; w: number; h: number };
/** An apartment block with balconies. Returns its windows, so they can be lit. */
export const block = (c: Ctx, x: number, base: number, cols: number, floors: number, seed: number, night = false): Window[] => {
  const cw = 52;
  const fh = 58;
  const w = cols * cw + 22;
  const h = floors * fh + 22;
  const top = base - h;
  const wall = night ? ['#4a4a86', '#3d4279', '#57488a', '#44507f'][seed % 4] : WALLS[seed % WALLS.length];
  rect(c, x, top, w, h, 3, vgrad(c, top, base, wall, night ? '#2a2b58' : wall), 5);
  c.fillStyle = 'rgba(30,20,60,0.13)';
  c.fillRect(x + w * 0.74, top + 3, w * 0.26 - 3, h - 4);
  rect(c, x - 7, top - 12, w + 14, 15, 2, night ? '#2b2c5c' : '#fff6e2', 4);
  // water tank and aerial on the roof
  rect(c, x + 16, top - 46, 40, 34, 5, night ? '#23244c' : '#2f3646', 4);
  stroke(c, [[x + w - 24, top - 12], [x + w - 24, top - 58]], 4, INK);
  stroke(c, [[x + w - 38, top - 48], [x + w - 10, top - 48]], 3, INK);
  const windows: Window[] = [];
  for (let f = 0; f < floors; f++)
    for (let i = 0; i < cols; i++) {
      const wx = x + 11 + i * cw + 10;
      const wy = top + 20 + f * fh;
      windows.push({ x: wx, y: wy, w: cw - 20, h: 32 });
      rect(c, wx, wy, cw - 20, 32, 2, night ? '#1d1f45' : '#5f8fb4', 3);
      if (!night) {
        c.fillStyle = 'rgba(255,255,255,0.4)';
        c.fillRect(wx + 4, wy + 4, 6, 24);
      }
      stroke(c, [[wx + (cw - 20) / 2, wy], [wx + (cw - 20) / 2, wy + 32]], 2.5, INK);
      if (rnd(seed * 9 + f * 5 + i) > 0.6) {
        rect(c, wx - 5, wy + 25, cw - 10, 15, 2, night ? '#5a5c98' : '#fffaf0', 3);
        if (!night && rnd(seed + f + i * 3) > 0.4) for (let k = 0; k < 4; k++) disc(c, wx + k * 10, wy + 23, 6, k % 2 ? '#4f9a45' : '#ff7a9a');
      }
    }
  return windows;
};

/** A row of ground-floor shops with striped awnings. */
export const shops = (c: Ctx, x0: number, count: number, base: number) => {
  const names = ['বই ঘর', 'চা স্টল', 'স্টেশনারি', 'লাইব্রেরি', 'ফটোকপি', 'কফি শপ'];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * 214;
    const tone = ['#d8404a', '#2f7de0', '#2e9a62', '#e8912a', '#8a45d0', '#169a8c'][i % 6];
    rect(c, x, base - 188, 208, 188, 3, '#fff1d8', 5);
    rect(c, x + 14, base - 104, 112, 104, 2, '#8fc6dd', 4);
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.fillRect(x + 26, base - 98, 14, 92);
    for (let k = 0; k < 4; k++) rect(c, x + 22 + k * 25, base - 30, 20, 26, 2, ['#e23a3f', '#ffd23c', '#35c98a', '#3f9bff'][(k + i) % 4], 2.5);
    rect(c, x + 140, base - 104, 54, 104, 2, '#9a5a30', 4);
    disc(c, x + 184, base - 50, 4, '#ffd23c');
    rect(c, x + 6, base - 184, 196, 42, 5, tone, 4);
    c.font = '800 30px "Baloo Da 2", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    c.fillText(names[i % names.length], x + 104, base - 161);
    for (let k = 0; k < 8; k++)
      shape(c, k % 2 ? '#fff' : tone, () => {
        c.moveTo(x + 2 + k * 25.6, base - 140);
        c.lineTo(x + 2 + (k + 1) * 25.6, base - 140);
        c.lineTo(x + 2 + (k + 1) * 25.6, base - 112);
        c.arc(x + 2 + (k + 0.5) * 25.6, base - 112, 12.8, 0, Math.PI);
      }, 3);
  }
};

export const lamp = (c: Ctx, x: number, base: number, h: number, lit = 0) => {
  stroke(c, [[x, base], [x, base - h], [x + 46, base - h - 18]], 12, INK);
  stroke(c, [[x, base], [x, base - h], [x + 46, base - h - 18]], 6, '#5b6684');
  rect(c, x + 36, base - h - 26, 44, 13, 6, '#dfe6f2', 4);
  if (lit) glow(c, x + 58, base - h - 10, 130, 'rgba(255,225,140,0.9)', lit);
};
export const cityTree = (c: Ctx, x: number, base: number, s: number, seed: number) =>
  at(c, x, base, s, 0, () => {
    rect(c, -9, -90, 18, 92, 4, '#7d5230', 4);
    foliage(c, 0, -140, 78, 70, seed, ['#1f5a34', '#3c8a3f', '#8fcc50']);
  });

/** Elevated track. The train is drawn separately because it moves. */
export const viaduct = (c: Ctx, y: number, base: number) => {
  for (let x = -760; x < 1900; x += 330) {
    rect(c, x - 20, y + 30, 40, base - y - 28, 3, vgrad(c, y, base, '#cfd6e2', '#97a1b5'), 5);
    shape(c, '#c3cbda', () => {
      c.moveTo(x - 64, y + 30);
      c.lineTo(x + 64, y + 30);
      c.lineTo(x + 22, y + 66);
      c.lineTo(x - 22, y + 66);
      c.closePath();
    }, 5);
  }
  rect(c, -820, y, 2700, 34, 0, vgrad(c, y, y + 34, '#e6ebf3', '#a9b3c6'), 5);
  stroke(c, [[-820, y - 16], [1880, y - 16]], 5, '#7f8aa3');
  for (let x = -800; x < 1880; x += 46) stroke(c, [[x, y - 16], [x, y]], 4, '#7f8aa3');
};
/** Metro train; `x` is its front, travelling right. */
export const metro = (c: Ctx, x: number, y: number) => {
  for (let i = 0; i < 4; i++) {
    const cx = x - (i + 1) * 236;
    rect(c, cx, y - 92, 230, 80, i ? 8 : [8, 44, 12, 8], vgrad(c, y - 92, y - 12, '#ffffff', '#cdd8e8'), 5);
    c.fillStyle = '#0f8f5f';
    c.fillRect(cx + 4, y - 36, i ? 222 : 216, 9);
    c.fillStyle = '#e23a3f';
    c.fillRect(cx + 4, y - 25, i ? 222 : 216, 5);
    for (let k = 0; k < 5; k++) rect(c, cx + 14 + k * (i ? 42 : 37), y - 80, 30, 34, 5, '#33507e', 3);
    if (!i) shape(c, '#33507e', () => {
      c.moveTo(cx + 196, y - 80);
      c.quadraticCurveTo(cx + 222, y - 74, cx + 226, y - 46);
      c.lineTo(cx + 200, y - 46);
      c.closePath();
    }, 3);
  }
};
const wheel = (c: Ctx, x: number, y: number, r: number, t: number, spokes = false) => {
  disc(c, x, y, r, spokes ? 'rgba(255,255,255,0.12)' : '#23242f', spokes ? 6 : 4);
  if (spokes) for (let i = 0; i < 6; i++) stroke(c, [[x, y], [x + Math.cos(t + i * 1.05) * r, y + Math.sin(t + i * 1.05) * r]], 2, INK);
  disc(c, x, y, r * 0.35, '#cfd6e2', 3);
};
export const bus = (c: Ctx, x: number, y: number, s: number, t: number) =>
  at(c, x, y + Math.sin(t * 14) * 1.5, s, 0, () => {
    rect(c, -170, -150, 340, 128, [18, 24, 8, 8], vgrad(c, -150, -22, '#ff5a63', '#c4242f'), 6);
    rect(c, -160, -62, 322, 13, 0, '#fff', 0);
    for (let i = 0; i < 5; i++) rect(c, -152 + i * 54, -134, 46, 50, 6, '#bfe6ff', 4);
    rect(c, 120, -134, 42, 62, [6, 16, 4, 4], '#dff3ff', 4);
    c.font = '800 25px "Baloo Da 2", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.fillText('স্কুল বাস', -20, -31);
    [-104, 100].forEach(k => wheel(c, k, -20, 26, t));
    disc(c, 164, -44, 7, '#ffe27a', 3);
  });
export const cng = (c: Ctx, x: number, y: number, s: number, t: number) =>
  at(c, x, y + Math.sin(t * 19) * 1.5, s, 0, () => {
    shape(c, vgrad(c, -122, -20, '#35b06c', '#1b7a48'), () => {
      c.moveTo(-86, -20);
      c.lineTo(-86, -96);
      c.quadraticCurveTo(-84, -122, -56, -122);
      c.lineTo(28, -122);
      c.quadraticCurveTo(58, -100, 70, -58);
      c.quadraticCurveTo(92, -50, 90, -20);
      c.closePath();
    }, 6);
    rect(c, -64, -104, 46, 42, 5, '#d8f0ff', 4);
    shape(c, '#d8f0ff', () => {
      c.moveTo(-6, -104);
      c.lineTo(24, -104);
      c.lineTo(50, -62);
      c.lineTo(-6, -62);
      c.closePath();
    }, 4);
    [-52, 62].forEach(k => wheel(c, k, -16, 18, t));
  });
export const rickshaw = (c: Ctx, x: number, y: number, s: number, t: number) =>
  at(c, x, y, s, 0, () => {
    shape(c, vgrad(c, -150, -60, '#ff6aa8', '#8a45d0'), () => {
      c.moveTo(-96, -62);
      c.quadraticCurveTo(-112, -152, -34, -150);
      c.quadraticCurveTo(-10, -148, -14, -122);
      c.quadraticCurveTo(-52, -118, -48, -62);
      c.closePath();
    }, 6);
    [-84, -64, -44].forEach((k, i) => disc(c, k, -92 - i * 14, 7, ['#ffd23c', '#35c98a', '#fff'][i], 3));
    rect(c, -98, -66, 74, 24, 5, '#e23a3f', 5);
    stroke(c, [[-60, -38], [20, -40], [58, -86]], 7, INK);
    stroke(c, [[20, -40], [12, -72]], 6, INK);
    stroke(c, [[50, -92], [70, -96]], 6, INK);
    wheel(c, -62, -28, 28, t * 5, true);
    wheel(c, 74, -28, 28, t * 5, true);
    // rider
    const kick = Math.sin(t * 5) * 9;
    stroke(c, [[12, -78], [32, -52 + kick], [22, -26 - kick]], 13, '#3a5fb0');
    stroke(c, [[12, -80], [26, -124]], 24, INK);
    stroke(c, [[12, -80], [26, -124]], 17, '#ffb43c');
    stroke(c, [[26, -118], [56, -94]], 9, '#a9693f');
    disc(c, 34, -146, 16, '#a9693f', 4);
    shape(c, '#ee3d48', () => c.arc(34, -150, 17, Math.PI, 0), 4);
  });
export const road = (c: Ctx, y: number) => {
  c.fillStyle = '#d9d3c7';
  c.fillRect(-800, y - 26, 2600, 30);
  for (let x = -800; x < 1800; x += 60) stroke(c, [[x, y - 26], [x, y]], 2, 'rgba(80,70,90,0.3)');
  c.fillStyle = vgrad(c, y, 960, '#5a6078', '#3a3f55');
  c.fillRect(-800, y, 2600, 960 - y);
  c.fillStyle = '#f4e6a8';
  for (let x = -790; x < 1800; x += 150) c.fillRect(x, y + (900 - y) * 0.42, 84, 9);
  stroke(c, [[-800, y], [1800, y]], 6, INK);
};
/** Kerbside pavement in the foreground, for characters to stand on. */
export const pavement = (c: Ctx, y: number) => {
  c.fillStyle = vgrad(c, y, 960, '#f0dfc4', '#cdb08c');
  c.fillRect(-800, y, 2600, 960 - y);
  for (let r = 0; r < 4; r++) {
    const py = y + r * 44;
    stroke(c, [[-800, py], [1800, py]], r ? 2.5 : 7, r ? 'rgba(110,75,50,0.35)' : INK);
    for (let i = 0; i < 30; i++) stroke(c, [[-800 + i * 92 + (r % 2) * 46, py], [-812 + i * 92 + (r % 2) * 46, py + 44]], 2.5, 'rgba(110,75,50,0.3)');
  }
};
