/** Small ink-outlined pictures used to dress scenes for a subject. Each fits a circle of radius 50. */
import { at, Ctx, disc, hgrad, INK, oval, rect, shape, starPath, stroke, TAU, text, vgrad } from './draw';

type Draw = (c: Ctx, t: number) => void;
const poly = (c: Ctx, fill: string | CanvasGradient, pts: [number, number][], ink = 4) =>
  shape(c, fill, () => {
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }, ink);

const ICONS: Record<string, Draw> = {
  atom: (c, t) => {
    [0, 1, 2].forEach(i => {
      const a = (i * Math.PI) / 3;
      oval(c, 0, 0, 46, 17, 'rgba(0,0,0,0)', 9, a);
      c.strokeStyle = ['#4cc3ff', '#ff6b8b', '#ffd23c'][i];
      c.lineWidth = 5;
      c.stroke();
      const p = t * 2.4 + i * 2;
      const x = Math.cos(p) * 46;
      const y = Math.sin(p) * 17;
      disc(c, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 7, '#fff', 3);
    });
    disc(c, 0, 0, 12, '#ff4b52', 4);
  },
  flask: (c, t) => {
    const body = () => {
      c.moveTo(-12, -44);
      c.lineTo(-12, -12);
      c.lineTo(-40, 34);
      c.quadraticCurveTo(-42, 46, -28, 46);
      c.lineTo(28, 46);
      c.quadraticCurveTo(42, 46, 40, 34);
      c.lineTo(12, -12);
      c.lineTo(12, -44);
      c.closePath();
    };
    shape(c, 'rgba(235,250,255,0.92)', body, 0);
    c.save();
    c.beginPath();
    body();
    c.clip();
    c.fillStyle = vgrad(c, 8, 46, '#5be0a0', '#12936a');
    c.fillRect(-50, 10 + Math.sin(t * 3) * 2, 100, 60);
    [0, 1, 2].forEach(i => disc(c, -16 + i * 15, 44 - ((t * 22 + i * 17) % 44), 4, 'rgba(255,255,255,0.8)'));
    c.restore();
    shape(c, 'rgba(0,0,0,0)', body, 5);
    rect(c, -18, -50, 36, 10, 4, '#dbe8f2', 4);
  },
  tube: c => {
    c.save();
    c.rotate(0.4);
    rect(c, -14, -44, 28, 88, [4, 4, 14, 14], '#eefaff', 5);
    rect(c, -11, -4, 22, 45, [0, 0, 11, 11], '#ff6bb0', 0);
    rect(c, -19, -50, 38, 10, 4, '#dbe8f2', 4);
    c.restore();
  },
  dna: (c, t) => {
    for (let i = 0; i < 9; i++) {
      const y = -44 + i * 11;
      const x = Math.sin(i * 0.8 + t * 2) * 24;
      stroke(c, [[-x, y], [x, y]], 4, '#cfe3ff');
      disc(c, -x, y, 7, '#ff5a7a', 3);
      disc(c, x, y, 7, '#3f9bff', 3);
    }
  },
  leaf: c => {
    shape(c, vgrad(c, -45, 45, '#8fdc5a', '#2f9a48'), () => {
      c.moveTo(-34, 40);
      c.quadraticCurveTo(-50, -34, 42, -44);
      c.quadraticCurveTo(48, 40, -34, 40);
    }, 5);
    stroke(c, [[-42, 48], [22, -24]], 4, '#1d6b33');
    [[-14, 16, -20, -8], [2, -2, 0, -26], [-6, 8, 20, 12]].forEach(([a, b, d, e]) => stroke(c, [[a, b], [d, e]], 3, '#1d6b33'));
  },
  microscope: c => {
    rect(c, -34, 36, 68, 12, 4, '#3b4668', 4);
    c.beginPath();
    c.arc(-2, 6, 32, -1.1, 1.4);
    c.strokeStyle = INK;
    c.lineWidth = 15;
    c.stroke();
    c.strokeStyle = '#5a6ca8';
    c.lineWidth = 8;
    c.stroke();
    c.save();
    c.rotate(-0.35);
    rect(c, -12, -48, 20, 52, 4, '#dbe5fa', 4);
    rect(c, -9, 4, 14, 12, 3, '#ffb43c', 4);
    c.restore();
    rect(c, -30, 20, 36, 8, 3, '#3b4668', 4);
  },
  magnet: c => {
    c.beginPath();
    c.arc(0, -4, 28, 0, Math.PI, true);
    c.lineTo(-28, 34);
    c.moveTo(28, -4);
    c.lineTo(28, 34);
    c.strokeStyle = INK;
    c.lineWidth = 29;
    c.stroke();
    c.strokeStyle = '#ee3d48';
    c.lineWidth = 20;
    c.stroke();
    [-28, 28].forEach(x => rect(c, x - 11, 24, 22, 20, 0, '#eef2f8', 4));
  },
  bulb: (c, t) => {
    disc(c, 0, -10, 46, `rgba(255,220,90,${0.28 + Math.sin(t * 5) * 0.1})`);
    shape(c, vgrad(c, -46, 22, '#fff3a8', '#ffc52e'), () => {
      c.arc(0, -14, 31, Math.PI * 0.76, Math.PI * 0.24);
      c.lineTo(13, 24);
      c.lineTo(-13, 24);
      c.closePath();
    }, 5);
    stroke(c, [[-9, -8], [-4, 16]], 3, '#c98412');
    stroke(c, [[9, -8], [4, 16]], 3, '#c98412');
    rect(c, -13, 24, 26, 20, 5, '#9aa6bd', 4);
  },
  gear: (c, t) => {
    c.save();
    c.rotate(t * 0.9);
    shape(c, vgrad(c, -46, 46, '#c3cfe2', '#7f8fae'), () => {
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * TAU;
        const r = i % 4 < 2 ? 46 : 35;
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
    }, 5);
    disc(c, 0, 0, 15, '#ffb43c', 5);
    c.restore();
  },
  rocket: (c, t) => {
    c.save();
    c.rotate(0.6);
    poly(c, '#ffb43c', [[-10, 28], [0, 46 + Math.sin(t * 20) * 6], [10, 28]], 4);
    [-1, 1].forEach(d => poly(c, '#e23a3f', [[d * 14, 4], [d * 30, 28], [d * 12, 24]]));
    shape(c, hgrad(c, -18, 18, '#ffffff', '#cfdaea'), () => {
      c.moveTo(0, -50);
      c.quadraticCurveTo(28, -14, 14, 28);
      c.lineTo(-14, 28);
      c.quadraticCurveTo(-28, -14, 0, -50);
    }, 5);
    disc(c, 0, -10, 9, '#4aa9ff', 4);
    c.restore();
  },
  planet: c => {
    disc(c, 0, 0, 29, vgrad(c, -30, 30, '#ffc46b', '#e8743c'), 5);
    c.save();
    c.rotate(-0.35);
    c.beginPath();
    c.ellipse(0, 0, 49, 14, 0, -0.35, Math.PI + 0.35);
    c.strokeStyle = INK;
    c.lineWidth = 12;
    c.stroke();
    c.strokeStyle = '#8fd0ff';
    c.lineWidth = 6;
    c.stroke();
    c.restore();
  },
  coin: (c, t) => {
    c.save();
    c.scale(0.55 + 0.45 * Math.abs(Math.cos(t * 1.6)), 1);
    disc(c, 0, 0, 43, vgrad(c, -43, 43, '#ffe680', '#f0a01e'), 5);
    shape(c, 'rgba(0,0,0,0)', () => c.arc(0, 0, 33, 0, TAU), 4, '#c97a10');
    text(c, '৳', 0, 4, 52, '#8a4a08');
    c.restore();
  },
  bars: (c, t) => {
    [22, 40, 58, 80].forEach((h, i) => {
      const g = h * (0.85 + 0.15 * Math.sin(t * 2.4 + i));
      rect(c, -42 + i * 22, 42 - g, 17, g, 3, ['#4c9bff', '#35c98a', '#ffb43c', '#ff5a63'][i], 4);
    });
    stroke(c, [[-49, 44], [49, 44]], 6, INK);
  },
  pie: c => {
    [['#4c9bff', 0, 2.5], ['#ffb43c', 2.5, 4.3], ['#35c98a', 4.3, TAU]].forEach(([k, a, b]) =>
      shape(c, k as string, () => {
        c.moveTo(0, 0);
        c.arc(0, 0, 42, a as number, b as number);
        c.closePath();
      }, 5)
    );
  },
  trend: c => {
    rect(c, -46, -38, 92, 78, 10, '#fff', 5);
    stroke(c, [[-34, 24], [-14, 2], [4, 10], [34, -24]], 7, '#1fa971');
    poly(c, '#1fa971', [[40, -32], [36, -10], [19, -26]], 0);
  },
  ledger: c => {
    rect(c, -36, -44, 74, 90, 6, '#2e8b62', 5);
    rect(c, -26, -36, 56, 74, 3, '#fffdf2', 3);
    [-22, -6, 10, 26].forEach(y => stroke(c, [[-20, y], [24, y]], 3, '#b9c4d2'));
    stroke(c, [[2, -34], [2, 36]], 3, '#e23a3f');
  },
  calculator: c => {
    rect(c, -32, -46, 64, 92, 9, '#46517a', 5);
    rect(c, -23, -37, 46, 21, 4, '#c8f0d2', 3);
    for (let i = 0; i < 9; i++) rect(c, -23 + (i % 3) * 17, -8 + Math.floor(i / 3) * 16, 12, 11, 3, i === 8 ? '#ff8a3c' : '#eef2fb', 2);
  },
  megaphone: (c, t) => {
    c.save();
    c.rotate(-0.25 + Math.sin(t * 6) * 0.05);
    rect(c, -22, 8, 13, 30, 4, '#8a2030', 4);
    poly(c, vgrad(c, -36, 36, '#ff6a72', '#d3202f'), [[-28, -12], [26, -36], [26, 32], [-28, 12]], 5);
    rect(c, -40, -13, 15, 26, 5, '#fff', 4);
    oval(c, 27, -2, 8, 34, '#ffd9dc', 5);
    [-22, 0, 22].forEach(y => stroke(c, [[40, y * 0.8], [50, y]], 5, '#ffb43c'));
    c.restore();
  },
  target: c => {
    [42, 30, 18, 7].forEach((r, i) => disc(c, 0, 0, r, i % 2 ? '#fff' : '#ee3d48', i ? 0 : 5));
    stroke(c, [[2, -2], [42, -42]], 7, INK);
    poly(c, '#ffb43c', [[34, -48], [50, -50], [48, -34], [36, -34]], 3);
  },
  briefcase: c => {
    rect(c, -16, -36, 32, 18, 6, 'rgba(0,0,0,0)', 7);
    rect(c, -45, -24, 90, 62, 9, vgrad(c, -24, 38, '#b8713a', '#7c4823'), 5);
    stroke(c, [[-43, 4], [43, 4]], 5, '#5a3018');
    rect(c, -8, -4, 16, 16, 3, '#ffd23c', 4);
  },
  globe: (c, t) => {
    disc(c, 0, 0, 42, vgrad(c, -42, 42, '#63c0f5', '#2277c9'), 5);
    c.save();
    c.beginPath();
    c.arc(0, 0, 40, 0, TAU);
    c.clip();
    const s = ((t * 14) % 110) - 55;
    [[-30, -12, 20, 15], [6, 12, 17, 20], [34, -18, 16, 12], [80, -12, 20, 15], [-76, 12, 17, 20]].forEach(([x, y, a, b]) => oval(c, x + s, y, a, b, '#6cc65a'));
    c.restore();
  },
  map: c => {
    poly(c, '#fff3d0', [[-46, -30], [-16, -40], [16, -30], [46, -40], [46, 30], [16, 40], [-16, 30], [-46, 40]], 5);
    stroke(c, [[-16, -38], [-16, 30]], 3, '#c9b184');
    stroke(c, [[16, -30], [16, 38]], 3, '#c9b184');
    stroke(c, [[-34, 20], [-10, 2], [8, 12], [28, -14]], 5, '#4aa9ff');
    shape(c, '#e23a3f', () => {
      c.moveTo(28, -12);
      c.quadraticCurveTo(12, -34, 28, -40);
      c.quadraticCurveTo(44, -34, 28, -12);
    }, 4);
  },
  scale: (c, t) => {
    const a = Math.sin(t * 1.6) * 8;
    stroke(c, [[0, -40], [0, 38]], 8, INK);
    stroke(c, [[-38, -28 + a], [38, -28 - a]], 7, INK);
    rect(c, -22, 36, 44, 10, 4, '#d9a33c', 4);
    [[-38, a], [38, -a]].forEach(([x, d]) => {
      stroke(c, [[x - 12, 6 + d], [x, -27 + d], [x + 12, 6 + d]], 3, INK);
      shape(c, '#ffc93c', () => c.arc(x, 6 + d, 15, 0, Math.PI), 4);
    });
    disc(c, 0, -42, 7, '#ffc93c', 4);
  },
  parliament: c => {
    rect(c, -48, 32, 96, 12, 2, '#c9c2b4', 4);
    [-34, 0, 34].forEach((x, i) => {
      const h = i === 1 ? 66 : 46;
      rect(c, x - 17, 32 - h, 34, h, 2, '#e6dfd0', 4);
      if (i === 1) disc(c, x, -10, 10, '#8a8374', 3);
      else poly(c, '#8a8374', [[x - 10, 20], [x, 0], [x + 10, 20]], 3);
    });
  },
  ballot: c => {
    rect(c, -38, -8, 76, 52, 5, '#3f7fd8', 5);
    rect(c, -22, -12, 44, 9, 3, '#1c3f7a', 3);
    c.save();
    c.translate(0, -24);
    c.rotate(-0.1);
    rect(c, -16, -24, 32, 36, 3, '#fff', 4);
    stroke(c, [[-8, -8], [-2, -1], [9, -15]], 5, '#1fa971');
    c.restore();
    rect(c, -30, -5, 60, 14, 2, '#3f7fd8', 0);
  },
  minar: c => {
    disc(c, 0, -12, 23, '#e23a3f', 4);
    [[-36, 46, 0], [-19, 60, 0], [0, 84, 1], [19, 60, 0], [36, 46, 0]].forEach(([x, h]) => {
      rect(c, x - 6.5, 42 - h, 13, h, 0, '#ffffff', 4);
      stroke(c, [[x, 38], [x, 48 - h]], 2.5, '#aab4c4');
    });
    rect(c, -48, 40, 96, 9, 2, '#c4574a', 4);
  },
  scroll: c => {
    rect(c, -32, -34, 64, 70, 2, '#ffefc4', 4);
    [-38, 36].forEach(y => rect(c, -42, y - 8, 84, 16, 8, '#e0b870', 4));
    [-18, -4, 10, 22].forEach(y => stroke(c, [[-22, y], [y === 22 ? 6 : 22, y]], 3.5, '#a47a3c'));
  },
  quill: c => {
    rect(c, 8, 18, 34, 28, 6, '#2b3478', 4);
    shape(c, vgrad(c, -48, 24, '#ffffff', '#9fc3ff'), () => {
      c.moveTo(20, 22);
      c.quadraticCurveTo(-46, 6, -40, -48);
      c.quadraticCurveTo(10, -36, 20, 22);
    }, 4);
    stroke(c, [[24, 28], [-30, -38]], 3, INK);
  },
  book: c => {
    [-1, 1].forEach(d =>
      shape(c, d < 0 ? '#fffdf2' : '#f3ecd8', () => {
        c.moveTo(0, -24);
        c.quadraticCurveTo(d * 24, -40, d * 46, -28);
        c.lineTo(d * 46, 30);
        c.quadraticCurveTo(d * 24, 18, 0, 34);
        c.closePath();
      }, 5)
    );
    [-10, 2, 14].forEach(y => [-1, 1].forEach(d => stroke(c, [[d * 9, y], [d * 36, y - 6]], 3, '#b3a98f')));
  },
  laptop: (c, t) => {
    rect(c, -36, -34, 72, 52, 6, '#2b3150', 5);
    rect(c, -29, -27, 58, 38, 2, '#16203f', 0);
    ['#5be0a0', '#ffd23c', '#6bb8ff'].forEach((k, i) => stroke(c, [[-22, -18 + i * 11], [-22 + 14 + ((t * 24 + i * 13) % 30), -18 + i * 11]], 4, k));
    poly(c, '#b9c4dc', [[-40, 20], [40, 20], [50, 36], [-50, 36]], 4);
  },
  chip: c => {
    for (let i = 0; i < 4; i++) {
      const k = -21 + i * 14;
      stroke(c, [[k, -44], [k, 44]], 5, '#ffc93c');
      stroke(c, [[-44, k], [44, k]], 5, '#ffc93c');
    }
    rect(c, -31, -31, 62, 62, 7, '#1f6b52', 5);
    rect(c, -16, -16, 32, 32, 4, '#0f3a2c', 3);
  },
  heartbeat: (c, t) => {
    const s = 1 + Math.max(0, Math.sin(t * 6)) * 0.09;
    c.save();
    c.scale(s, s);
    shape(c, vgrad(c, -40, 40, '#ff6a7c', '#d3203a'), () => {
      c.moveTo(0, 42);
      c.bezierCurveTo(-76, -6, -40, -62, 0, -22);
      c.bezierCurveTo(40, -62, 76, -6, 0, 42);
    }, 5);
    stroke(c, [[-36, 0], [-14, 0], [-6, -17], [6, 16], [13, 0], [36, 0]], 5, '#fff');
    c.restore();
  },
  stethoscope: c => {
    [INK, '#3f7fd8'].forEach((k, i) => {
      c.beginPath();
      c.moveTo(-28, -44);
      c.quadraticCurveTo(-32, 6, -8, 6);
      c.quadraticCurveTo(16, 6, 12, -44);
      c.moveTo(-8, 6);
      c.quadraticCurveTo(-8, 42, 14, 40);
      c.quadraticCurveTo(32, 38, 32, 14);
      c.strokeStyle = k;
      c.lineWidth = i ? 7 : 14;
      c.lineCap = 'round';
      c.stroke();
    });
    disc(c, 32, 6, 13, '#dfe6f2', 5);
  },
  brain: c => {
    [-1, 1].forEach(d => {
      shape(c, d < 0 ? '#ff9fb8' : '#ff87a6', () => {
        c.moveTo(0, -38);
        c.bezierCurveTo(d * 30, -52, d * 50, -26, d * 42, -6);
        c.bezierCurveTo(d * 54, 18, d * 34, 42, 0, 36);
        c.closePath();
      }, 5);
      stroke(c, [[d * 14, -28], [d * 22, -12], [d * 10, 0], [d * 24, 12], [d * 12, 24]], 4, '#b8385f');
    });
  },
  gavel: (c, t) => {
    rect(c, -40, 34, 54, 11, 4, '#7a4520', 4);
    c.save();
    c.translate(16, 16);
    c.rotate(-0.6 - Math.max(0, Math.sin(t * 3)) * 0.35);
    rect(c, -6, -6, 50, 11, 5, '#c98647', 4);
    rect(c, -38, -21, 36, 42, 6, '#a4602f', 5);
    c.restore();
  },
  palette: c => {
    shape(c, '#f0c48a', () => {
      c.ellipse(0, 0, 46, 37, 0.1, 0.5, TAU + 0.1);
      c.quadraticCurveTo(20, 8, 22, 26);
    }, 5);
    ['#e23a3f', '#3f9bff', '#35c98a', '#ffd23c', '#a56bff'].forEach((k, i) => disc(c, -26 + i * 13, i % 2 ? -21 : -10, 7.5, k, 3));
  },
  moon: (c, t) => {
    shape(c, vgrad(c, -44, 44, '#fff0a0', '#f2b632'), () => {
      c.arc(0, 0, 42, 0.6, TAU - 0.6);
      c.quadraticCurveTo(-26, 0, 34.6, 23.7);
    }, 5);
    at(c, 24, 0, 1 + Math.sin(t * 4) * 0.1, 0, () => shape(c, '#fff', () => starPath(c, 0, 0, 15), 4));
  },
  tractor: c => {
    rect(c, -36, -12, 58, 28, 5, '#e23a3f', 5);
    rect(c, -28, -40, 32, 30, 4, '#bfe6ff', 5);
    stroke(c, [[14, -14], [14, -34]], 6, INK);
    disc(c, -20, 24, 22, '#2b2b36', 4);
    disc(c, -20, 24, 9, '#ffc93c', 3);
    disc(c, 26, 30, 14, '#2b2b36', 4);
    disc(c, 26, 30, 5, '#ffc93c', 3);
  },
  home: c => {
    rect(c, -30, -8, 60, 50, 3, '#fff0cf', 5);
    poly(c, '#e2564b', [[-46, -6], [0, -46], [46, -6]], 5);
    rect(c, -10, 12, 20, 30, 2, '#8a5226', 4);
  },
  people: c => {
    [[-26, 6, '#4c9bff'], [26, 6, '#35c98a'], [0, 0, '#ff8a3c']].forEach(([x, y, k]) => {
      shape(c, k as string, () => c.ellipse(x as number, 42, 21, 32 + (6 - (y as number)), 0, Math.PI, 0), 4);
      disc(c, x as number, (y as number) - 16, 14, '#d9a077', 4);
    });
  },
  ruler: c => {
    c.save();
    c.rotate(-0.7);
    rect(c, -48, -13, 96, 26, 4, '#ffd23c', 5);
    for (let i = 0; i < 10; i++) stroke(c, [[-40 + i * 9, -11], [-40 + i * 9, i % 2 ? -3 : 2]], 3, INK);
    c.restore();
  },
};

/** Draws a named picture, or the letter or symbol itself as raised lettering. */
export const drawIcon = (c: Ctx, name: string, x: number, y: number, scale: number, rot: number, t: number, color = '#ffd23c') =>
  at(c, x, y, scale, rot, () => {
    const icon = ICONS[name];
    if (icon) return icon(c, t);
    const size = name.length > 2 ? 54 : 88;
    text(c, name, 3, 7, size, INK, { outline: INK, outlineWidth: 16 });
    text(c, name, 0, 0, size, color, { outline: INK, outlineWidth: 13 });
  });
export const ICON_NAMES = Object.keys(ICONS);
