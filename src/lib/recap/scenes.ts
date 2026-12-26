/**
 * The illustrated full-screen scenes. Each one is 1548 x 871 units and is scaled up to the video.
 * `stage(ox)` moves a scene's own x = 0 to `ox`, which leaves room for the stat cards beside it.
 */
import {
  at, books, clamp, cloud, confetti, Ctx, disc, ellipsis, foliage, glow, grass, hgrad, hut, INK, inOut, LEAF_DARK, lerp, makeCanvas,
  outBack, outCubic, oval, palm, rect, rnd, seg, setFont, shape, spring, starPath, stroke, TAU, text, tree, vgrad, wood, wrap,
} from './draw';
import { block, bus, cityTree, cng, lamp, metro, pavement, rickshaw, road, shops, skyline, viaduct, type Window } from './city';
import { figure, STRIDE, type FigureOptions } from './figure';
import { drawIcon } from './icons';
import type { RecapView } from './types';

export const SCENE_W = 1548;
export const SCENE_H = 871;
export const SCENE_SCALE = 1920 / SCENE_W;
/** Painted larger than shown even at full zoom: Chrome draws enlarged layers about five times slower. */
const LAYER_SCALE = SCENE_SCALE * 1.12;
const PAD_X = 120;
const PAD_Y = 80;

/** Artwork that is painted once, when first needed, and can be dropped again to free memory. */
class Layer {
  private canvas: HTMLCanvasElement | null = null;
  constructor(readonly depth: number, private ox: number, private paint: (ctx: Ctx) => void) {}
  get ready() {
    return this.canvas !== null;
  }
  get image() {
    if (!this.canvas) {
      this.canvas = makeCanvas((SCENE_W + PAD_X * 2) * LAYER_SCALE, (SCENE_H + PAD_Y * 2) * LAYER_SCALE);
      const ctx = this.canvas.getContext('2d')!;
      ctx.scale(LAYER_SCALE, LAYER_SCALE);
      ctx.translate(PAD_X + this.ox, PAD_Y);
      this.paint(ctx);
    }
    return this.canvas;
  }
  stamp(ctx: Ctx) {
    ctx.drawImage(this.image, -PAD_X - this.ox, -PAD_Y, SCENE_W + PAD_X * 2, SCENE_H + PAD_Y * 2);
  }
  release() {
    if (this.canvas) this.canvas.width = 0;
    this.canvas = null;
  }
}

export type SceneArt = {
  /** Shortest length in seconds. It is extended when the narration needs longer. */
  duration: number;
  draw: (ctx: Ctx, t: number) => void;
  /** Paint one missing layer ahead of time, so the next scene starts without a pause. */
  prepare: () => void;
  release: () => void;
};

type Frame = {
  ctx: Ctx;
  t: number;
  /** Draw a layer, shifted by the camera according to its depth. */
  put: (l: Layer) => void;
  /** Draw moving things at a given depth so they travel with the layers. */
  on: (depth: number, draw: () => void) => void;
};

const stage = (ox: number) => {
  const layers: Layer[] = [];
  const layer = (depth: number, paint: (ctx: Ctx) => void) => {
    const l = new Layer(depth, ox, paint);
    layers.push(l);
    return l;
  };
  const scene = (duration: number, paint: (f: Frame) => void, pan = 46): SceneArt => {
    const art: SceneArt = {
      duration,
      prepare: () => void layers.find(l => !l.ready)?.image,
      release: () => layers.forEach(l => l.release()),
      draw: (ctx, t) => {
        const p = clamp(t / art.duration);
        const camX = lerp(pan, -pan, inOut(p * 0.8 + 0.1));
        const camY = Math.sin(t * 0.7) * 6;
        ctx.save();
        const zoom = 1.02 + p * 0.06;
        ctx.translate(SCENE_W / 2, SCENE_H / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(ox - SCENE_W / 2, -SCENE_H / 2);
        const on = (depth: number, draw: () => void) => {
          ctx.save();
          ctx.translate(camX * depth, camY * depth);
          draw();
          ctx.restore();
        };
        paint({ ctx, t, put: l => on(l.depth, () => l.stamp(ctx)), on });
        ctx.restore();
      },
    };
    return art;
  };
  return { layer, scene };
};

// ---------- characters ----------
type HeroOptions = {
  /** Second they appear, or null to be there from the start. */
  enter?: number | null;
  /** Walk in from this far away (negative is from the left), arriving after this many seconds. Start the plan with 'walk'. */
  walk?: [distance: number, seconds: number];
  held?: () => void;
  /** False when something hides their feet. */
  shadow?: boolean;
};
/** How far along a walk is, 0..1: a steady pace that slows to a stop. */
const strolled = (t: number, seconds: number) => 1 - (1 - seg(t, 0, seconds)) ** 1.35;
/** The teacher, standing at (x, y). */
const hero = (f: Frame, v: RecapView, x: number, y: number, scale: number, plan: FigureOptions['plan'], o: HeroOptions = {}) => {
  const { ctx, t } = f;
  let walk: FigureOptions['walk'];
  let left = 0;
  if (o.walk) {
    const [distance, seconds] = o.walk;
    left = distance * (1 - strolled(t, seconds));
    // Counted back from the end, so they always stop with their feet together.
    walk = { phase: 0.3 - Math.abs(left) / scale / STRIDE, dir: distance < 0 ? 1 : -1 };
  }
  const enter = o.enter === undefined ? 0.4 : o.enter;
  const e = o.walk || enter === null ? 1 : seg(t, enter, 0.85);
  if (e <= 0) return;
  ctx.save();
  ctx.translate(x + left, y);
  if (o.shadow === false) ctx.translate(0, (1 - outCubic(e)) * 640 * scale);
  else if (e < 1) ctx.scale(lerp(0.5, 1, outCubic(e)), outBack(e));
  ctx.scale(scale, scale);
  figure(ctx, v.head, t, { plan, outfit: v.theme.outfit, held: o.held, shadow: o.shadow, walk });
  ctx.restore();
};
/** Subject pictures that pop in and bob about. */
const props = (f: Frame, v: RecapView, spots: [number, number, number][], start = 1) =>
  spots.forEach(([x, y, k], i) =>
    drawIcon(f.ctx, v.theme.icons[i % v.theme.icons.length], x + Math.sin(f.t * 1.1 + i * 2) * 8, y + Math.sin(f.t * 1.7 + i * 1.3) * 11, k * spring(seg(f.t, start + i * 0.18, 0.8)), Math.sin(f.t * 1.3 + i) * 0.13, f.t + i, ['#ffd23c', '#ff8fa0', '#8fe3ff', '#a8f0a0'][i % 4])
  );
export const drawTenTen = (ctx: Ctx, v: RecapView, x: number, y: number, r: number, t: number, o: { hop?: number; talk?: boolean } = {}) => {
  const phase = Math.abs(Math.sin(t * 4.6));
  const hop = phase * (o.hop ?? 0);
  const squash = o.hop ? (0.35 - phase) * 0.14 : o.talk ? Math.sin(t * 16) * 0.04 : Math.sin(t * 2.4) * 0.015;
  oval(ctx, x, y + r + 8, r * (0.7 - hop / 400), r * 0.12, 'rgba(0,0,0,0.25)');
  ctx.save();
  ctx.translate(x, y - hop);
  ctx.rotate(Math.sin(t * 1.9) * 0.09);
  ctx.scale(1 + squash, 1 - squash);
  disc(ctx, 0, 0, r + 5, '#fff');
  const img = v.tenTen;
  if (img) {
    const s = img.naturalHeight;
    const size = r / 0.387;
    ctx.drawImage(img, t % 2.7 > 2.54 ? s : 0, 0, s, s, -size / 2, -size / 2, size, size);
  } else disc(ctx, 0, 0, r, '#ff2d3f');
  ctx.restore();
};

/** Comic lettering that slams in, with a burst of lines behind it. */
const slam = (ctx: Ctx, str: string, x: number, y: number, size: number, t: number, start: number, fill: string, outline = INK, max = 520) => {
  const p = seg(t, start, 0.55);
  if (p <= 0) return;
  const burst = seg(t, start + 0.08, 0.5);
  if (burst < 1)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const r0 = size * (0.9 + burst * 1.1);
      ctx.globalAlpha = 1 - burst;
      stroke(ctx, [[x + Math.cos(a) * r0 * 1.4, y + Math.sin(a) * r0 * 0.8], [x + Math.cos(a) * r0 * 1.75, y + Math.sin(a) * r0]], 9, fill);
      ctx.globalAlpha = 1;
    }
  at(ctx, x, y, lerp(2.1, 1, outBack(p)), (1 - p) * -0.14 + Math.sin(t * 1.8) * 0.012, () => {
    ctx.globalAlpha = clamp(p * 3);
    text(ctx, str, 6, 9, size, 'rgba(0,0,0,0.35)', { max, outline: 'rgba(0,0,0,0.35)', outlineWidth: size * 0.2 });
    text(ctx, str, 0, 0, size, fill, { max, outline, outlineWidth: size * 0.2 });
    ctx.globalAlpha = 1;
  });
};
const birds = (ctx: Ctx, t: number, y: number, color = '#3d4a5c') => {
  for (let i = 0; i < 5; i++) {
    const x = ((t * 62 + i * 90 + 700 + rnd(i) * 60) % 2300) - 700;
    const by = y + rnd(i + 4) * 80 + Math.sin(t * 1.4 + i) * 10;
    const flap = Math.sin(t * 9 + i * 2) * 13;
    ctx.beginPath();
    ctx.moveTo(x - 24, by - flap);
    ctx.quadraticCurveTo(x - 9, by - 11, x, by);
    ctx.quadraticCurveTo(x + 9, by - 11, x + 24, by - flap);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
};
const treeline = (ctx: Ctx, y: number, h: number, seed: number, color: string) => {
  ctx.fillStyle = color;
  for (let i = 0; i < 138; i++) {
    ctx.beginPath();
    ctx.arc(-800 + i * 19, y, h * (0.45 + rnd(seed + i) * 0.55), 0, TAU);
    ctx.fill();
  }
  ctx.fillRect(-800, y, 2600, h);
};
/** Dust or fireflies drifting through the light. */
const motes = (ctx: Ctx, t: number, n: number, color: string, x0 = -560, x1 = 1500, y0 = 0, y1 = SCENE_H) => {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, (rnd(i) + t * 0.012 * (rnd(i + 3) - 0.3) + 1) % 1);
    const y = lerp(y1, y0, (rnd(i + 60) + t * 0.03 * (0.4 + rnd(i + 8))) % 1);
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
    disc(ctx, x, y, 2.5 + rnd(i + 30) * 4, color);
  }
  ctx.globalAlpha = 1;
};

// ---------- 1. opening: sunrise over the city ----------
export const opening = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(264);
  const sky = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 640, '#3f7fd6', '#8fc3f2', '#ffd9b0', '#ff9f7a');
    c.fillRect(-800, -80, 2600, 1040);
  });
  const clouds = layer(0.15, c => {
    [[190, 150, 0.9], [860, 215, 0.75], [1230, 110, 1], [-200, 230, 0.8]].forEach(([x, y, k], i) => cloud(c, x, y, k, 3 + i * 17, '#fffaf3', '#ffd6c4'));
  });
  const far = layer(0.25, c => {
    skyline(c, 620, 90, 300, 4, '#9db4dc');
    skyline(c, 640, 60, 220, 60, '#7690c4');
  });
  const mid = layer(0.5, c => {
    [[-390, 4, 6, 1], [-130, 3, 4, 2], [70, 3, 5, 3], [800, 3, 5, 4], [990, 4, 4, 0], [1230, 4, 7, 5]].forEach(([x, cols, floors, seed]) => block(c, x, 720, cols, floors, seed));
    for (let i = 0; i < 17; i++) cityTree(c, -390 + i * 112, 726, 0.6 + rnd(i) * 0.25, i * 8);
  });
  const track = layer(0.75, c => viaduct(c, 566, 730));
  const ground = layer(0.95, c => road(c, 726));
  return scene(6, f => {
    const { ctx, t, put, on } = f;
    put(sky);
    on(0.15, () => {
      const y = lerp(640, 400, outCubic(seg(t, 0, 3.4)));
      glow(ctx, 510, y, 470, 'rgba(255,214,130,0.95)');
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + t * 0.09;
        shape(ctx, 'rgba(255,243,200,0.17)', () => {
          ctx.moveTo(510, y);
          ctx.lineTo(510 + Math.cos(a) * 1200, y + Math.sin(a) * 1200);
          ctx.lineTo(510 + Math.cos(a + 0.15) * 1200, y + Math.sin(a + 0.15) * 1200);
        }, 0);
      }
      disc(ctx, 510, y, 84, '#fff6cf');
    });
    on(0.15, () => {
      ctx.translate(t * 13, 0);
      clouds.stamp(ctx);
    });
    put(far);
    birds(ctx, t, 250);
    put(mid);
    on(0.75, () => metro(ctx, -420 + t * 420, 562));
    put(track);
    put(ground);
    on(0.95, () => {
      cng(ctx, ((t * 190 + 1500) % 2300) - 600, 772, 0.85, t);
      rickshaw(ctx, ((t * 95 + 700) % 2300) - 600, 782, 0.86, t);
      bus(ctx, ((t * 250 + 300) % 2400) - 650, 868, 0.95, t);
    });
    props(f, v, [[-120, 170, 1.05], [1140, 170, 1.05], [-150, 400, 0.85], [1170, 400, 0.85]], 1.6);
    slam(ctx, `${v.digits(v.year)} রিক্যাপ`, 510, 215, 185, t, 0.6, '#ffd23c', INK, 1150);
    slam(ctx, 'আপনার শিক্ষকতার গল্প', 510, 392, 106, t, 1.2, '#ffffff', '#c4242f', 1200);
  }, 50);
};

// ---------- 2. meet the teacher: walking down a city street ----------
export const street = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(264);
  const sky = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 560, '#3f9be6', '#a8dcf8', '#f2fbff');
    c.fillRect(-800, -80, 2600, 1040);
    [[-140, 130, 1], [420, 90, 0.8], [1180, 150, 1.1]].forEach(([x, y, k], i) => cloud(c, x, y, k, i * 23));
    skyline(c, 560, 120, 330, 12, '#b5cdea');
  });
  const homes = layer(0.45, c => {
    [[-400, 4, 6, 3], [-165, 3, 5, 0], [15, 4, 7, 2], [245, 3, 5, 5], [430, 4, 6, 4], [665, 3, 7, 1], [850, 4, 5, 3], [1085, 3, 6, 2], [1265, 4, 7, 0]].forEach(([x, cols, floors, seed]) => block(c, x, 560, cols, floors, seed));
    shops(c, -410, 9, 640);
  });
  const ground = layer(0.8, c => road(c, 660));
  const near = layer(1, c => {
    pavement(c, 762);
    [-210, 1190].forEach((x, i) => cityTree(c, x, 790, 1.7, 14 + i * 30));
    [60, 930].forEach(x => lamp(c, x, 780, 330));
  });
  const arrive = 4.2;
  return scene(7, f => {
    const { ctx, t, put, on } = f;
    put(sky);
    birds(ctx, t, 150);
    put(homes);
    put(ground);
    on(0.8, () => {
      bus(ctx, -600 + t * 330, 742, 0.8, t);
      rickshaw(ctx, 760 + t * 70, 738, 0.8, t);
      cng(ctx, -260 + t * 150, 744, 0.78, t);
    });
    put(near);
    const p = strolled(t, arrive);
    on(1, () => {
      hero(f, v, 510, 822, 0.97, [[0, 'walk'], [arrive - 0.25, 'wave'], [arrive + 2.6, 'proud']], { walk: [-900, arrive] });
      drawTenTen(ctx, v, lerp(-560, 5, p), 800, 50, t, { hop: 46 });
    });
    props(f, v, [[205, 330, 0.9], [815, 330, 0.9], [90, 520, 0.8], [930, 520, 0.8]], arrive - 0.6);
    const e = seg(t, 1.6, 0.8);
    at(ctx, 510, lerp(-130, 118, outBack(e)), 1, Math.sin(t * 1.6) * 0.01, () => {
      [-1, 1].forEach(d => shape(ctx, v.theme.colors[2], () => {
        ctx.moveTo(d * 380, -22);
        ctx.lineTo(d * 480, -10);
        ctx.lineTo(d * 440, 36);
        ctx.lineTo(d * 480, 80);
        ctx.lineTo(d * 380, 72);
        ctx.closePath();
      }));
      rect(ctx, -420, -62, 840, 124, 18, vgrad(ctx, -62, 62, v.theme.colors[1], v.theme.colors[1]));
      stroke(ctx, [[-396, -44], [396, -44]], 4, 'rgba(255,255,255,0.5)');
      text(ctx, v.name, 0, 6, 74, '#fff', { max: 770 });
    });
  }, 30);
};

// ---------- 3. classes: the classroom ----------
export const classroom = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(528);
  const room = layer(0.45, c => {
    c.fillStyle = vgrad(c, -80, 760, '#ffe9bf', '#f6c98a');
    c.fillRect(-800, -80, 2600, 1030);
    c.fillStyle = '#7fb8a6';
    c.fillRect(-800, 610, 2600, 340);
    stroke(c, [[-800, 610], [1800, 610]], 10, '#f7f1df');
    // window with garden light
    rect(c, 800, 90, 260, 330, 10, '#fff7e4', 7);
    rect(c, 822, 112, 216, 286, 4, vgrad(c, 112, 398, '#8fd3f4', '#e8f9e0'), 4);
    c.save();
    c.beginPath();
    c.rect(824, 114, 212, 282);
    c.clip();
    foliage(c, 890, 400, 110, 80, 14, ['#2c6b3a', '#4f9a45', '#9bcf59']);
    foliage(c, 1010, 390, 90, 90, 41, ['#2c6b3a', '#4f9a45', '#9bcf59']);
    c.restore();
    stroke(c, [[930, 112], [930, 398]], 10, '#fff7e4');
    stroke(c, [[822, 255], [1038, 255]], 10, '#fff7e4');
    // chalkboard
    c.save();
    c.shadowColor = 'rgba(60,30,10,0.4)';
    c.shadowBlur = 26;
    c.shadowOffsetY = 14;
    wood(c, 30, 70, 720, 480, '#c98647', '#8a5226', 4);
    c.restore();
    rect(c, 62, 102, 656, 416, 6, vgrad(c, 102, 518, '#2c6a54', '#1c4a3b'), 5);
    c.globalAlpha = 0.07;
    for (let i = 0; i < 26; i++) stroke(c, [[70 + rnd(i) * 500, 120 + rnd(i + 3) * 380], [160 + rnd(i) * 540, 120 + rnd(i + 8) * 380]], 26, '#fff');
    c.globalAlpha = 1;
    rect(c, 300, 540, 180, 16, 5, '#8a5226', 4);
    [330, 372, 420].forEach((x, i) => rect(c, x, 528, 32, 12, 4, ['#fff', '#ffd76b', '#ff9aa8'][i], 2));
  });
  const desk = layer(1, c => {
    c.fillStyle = vgrad(c, 690, 960, '#d9a06a', '#a86a3c');
    c.fillRect(-800, 700, 2600, 260);
    for (let i = 0; i < 40; i++) stroke(c, [[-800 + i * 70, 700], [-900 + i * 78, 960]], 3, 'rgba(90,45,15,0.3)');
    stroke(c, [[-800, 700], [1800, 700]], 6, INK);
    // side table with books and a globe
    wood(c, 925, 636, 240, 24, '#e0a162', '#a9652f', 20);
    [948, 1128].forEach(x => rect(c, x, 660, 16, 110, 3, '#8a5226', 4));
    books(c, 1005, 636, 4, 2);
  });
  const benches = layer(1.5, c => {
    [-440, -240, 70, 265].forEach((x, i) => {
      const hair = ['#1d1512', '#2b1d16'][i % 2];
      shape(c, '#e8f0fa', () => {
        c.moveTo(x - 105, 960);
        c.quadraticCurveTo(x - 100, 800, x, 795);
        c.quadraticCurveTo(x + 100, 800, x + 105, 960);
      });
      disc(c, x, 735, 66, '#b97a50', 5);
      shape(c, hair, () => {
        c.arc(x, 726, 72, Math.PI * 0.94, Math.PI * 2.06);
        c.quadraticCurveTo(x + 62, 800, x, 798);
        c.quadraticCurveTo(x - 62, 800, x - 72, 730);
      });
    });
  });
  return scene(8, f => {
    const { ctx, t, put, on } = f;
    put(room);
    on(0.45, () => {
      // chalk lettering
      const write = (str: string, y: number, size: number, start: number, color: string) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(62, y - size, 656 * seg(t, start, 0.9), size * 2);
        ctx.clip();
        text(ctx, str, 355, y, size, color, { max: 500 });
        ctx.restore();
      };
      write(v.theme.bn, 168, 54, 0.6, '#ffd76b');
      write(v.theme.board[0], 285, 82, 1.3, '#f4fff8');
      write(v.theme.board[1], 405, 70, 2.1, '#bdf5d8');
      stroke(ctx, [[215, 212], [215 + 280 * seg(t, 1.2, 0.4), 208]], 5, 'rgba(255,215,107,0.9)');
    });
    // light shaft from the window
    on(0.5, () => {
      shape(ctx, hgrad(ctx, 1040, 300, 'rgba(255,248,205,0.5)', 'rgba(255,248,205,0)'), () => {
        ctx.moveTo(1040, 110);
        ctx.lineTo(1040, 400);
        ctx.lineTo(420, 900);
        ctx.lineTo(120, 900);
      }, 0);
      motes(ctx, t, 30, '#fffbe0', 350, 1000, 160, 820);
    });
    put(desk);
    on(1, () => {
      drawIcon(ctx, v.theme.icons[1], 1102, 588, 0.9, 0, t);
      hero(f, v, 815, 790, 1, [[0, 'walk'], [1.9, 'pointL'], [4.8, 'teach'], [7.6, 'proud']], { walk: [350, 2.1] });
    });
    on(1.5, () => {
      ctx.translate(0, Math.sin(t * 2.2) * 5);
      benches.stamp(ctx);
    });
  });
};

// ---------- 4. attendance: packed auditorium ----------
export const auditorium = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(528);
  const hall = layer(0.4, c => {
    c.fillStyle = vgrad(c, -80, 700, '#1b1244', '#4a2a86', '#7c3f9c');
    c.fillRect(-800, -80, 2600, 1030);
    c.fillStyle = vgrad(c, 610, 760, '#c77f45', '#6d3a1f');
    c.fillRect(-800, 610, 2600, 160);
    for (let i = -14; i < 18; i++) stroke(c, [[i * 90 - 150, 770], [250 + i * 34, 612]], 3, 'rgba(50,20,5,0.35)');
    // screen
    rect(c, 70, 70, 610, 420, 16, '#17102e', 7);
    rect(c, 92, 92, 566, 376, 8, vgrad(c, 92, 468, '#3a5bff', '#7a3cf0'), 0);
    for (let i = 0; i < 40; i++) disc(c, 92 + rnd(i) * 566, 92 + rnd(i + 9) * 376, 3 + rnd(i + 2) * 14, 'rgba(255,255,255,0.07)');
    stroke(c, [[375, 490], [375, 612]], 16, '#17102e');
  });
  const curtains = layer(0.8, c => {
    [-1, 1].forEach(d => {
      const x0 = d < 0 ? -648 : 1140;
      for (let i = 0; i < 6; i++) {
        const x = x0 - d * i * 32;
        shape(c, hgrad(c, x, x - d * 42, '#7d0f22', '#e0334a', '#8f1428'), () => {
          c.moveTo(x, -80);
          c.lineTo(x - d * 42, -80);
          c.quadraticCurveTo(x - d * (62 - i * 6), 300, x - d * 28, 640);
          c.lineTo(x, 640);
        }, 3);
      }
    });
    for (let i = -5; i < 9; i++)
      shape(c, vgrad(c, -80, 60, '#a81a30', '#e0334a', '#7d0f22'), () => {
        c.moveTo(-120 + i * 140, -80);
        c.quadraticCurveTo(-50 + i * 140, 120, 20 + i * 140, -80);
      }, 4);
  });
  const podium = layer(0.95, c => {
    shape(c, vgrad(c, 560, 780, '#b8713a', '#6e3a18'), () => {
      c.moveTo(690, 600);
      c.lineTo(950, 600);
      c.lineTo(925, 790);
      c.lineTo(715, 790);
      c.closePath();
    }, 6);
    wood(c, 670, 566, 300, 42, '#dd9c5c', '#a4622f', 3);
    shape(c, '#ffc93c', () => starPath(c, 820, 696, 44), 5);
    stroke(c, [[905, 566], [890, 505]], 7, '#22222c');
    oval(c, 888, 494, 13, 20, '#33333f', 4, -0.2);
  });
  const heads = Array.from({ length: 36 }, (_, i) => ({
    x: (i % 12) * 160 - 660 + (Math.floor(i / 12) % 2 ? 80 : 0),
    row: Math.floor(i / 12),
    up: rnd(i + 5) > 0.45,
  }));
  return scene(7.5, f => {
    const { ctx, t, put, on } = f;
    put(hall);
    on(0.4, () => {
      glow(ctx, 375, 280, 520, 'rgba(90,110,255,0.5)', 0.8 + Math.sin(t * 3) * 0.1);
      slam(ctx, 'সবাই হাজির!', 375, 215, 112, t, 1.2, '#ffd23c', '#1c1250', 520);
      ctx.globalAlpha = seg(t, 1.9, 0.4);
      text(ctx, 'কারণ আপনি আছেন', 375, 330, 56, '#fff', { weight: 600 });
      ctx.globalAlpha = 1;
      props(f, v, [[215, 418, 0.62], [322, 418, 0.62], [428, 418, 0.62], [535, 418, 0.62]], 2.1);
      ctx.globalAlpha = 1;
    });
    // sweeping spotlights
    [[180, 0.35], [540, -0.12], [900, -0.3], [-320, -0.2]].forEach(([x, a], i) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(x, -60);
      ctx.rotate(a + Math.sin(t * 1.2 + i * 2) * 0.16);
      shape(ctx, vgrad(ctx, 0, 900, ['rgba(255,190,120,0.5)', 'rgba(140,190,255,0.45)', 'rgba(255,240,190,0.55)'][i % 3], 'rgba(255,255,255,0)'), () => {
        ctx.moveTo(-18, 0);
        ctx.lineTo(18, 0);
        ctx.lineTo(150, 900);
        ctx.lineTo(-150, 900);
      }, 0);
      ctx.restore();
    });
    put(curtains);
    on(0.95, () => hero(f, v, 820, 880, 0.98, [[0, 'wave'], [2.4, 'teach'], [5, 'cheer']], { shadow: false }));
    put(podium);
    // The crowd bounces, waves and lifts phone lights.
    [0, 1, 2].forEach(row =>
      on(1.1 + row * 0.25, () => {
        heads.filter(h => h.row === row).forEach((h, i) => {
          const s = 0.8 + row * 0.22;
          const appear = outBack(seg(t, 0.4 + rnd(i + row * 9) * 1.2, 0.5));
          const wave = Math.max(0, Math.sin(t * 5 - h.x * 0.007)) * 24 * seg(t, 2.6, 0.6);
          const y = lerp(1100, 770 + row * 62, appear) - wave;
          const shade = ['#3a235f', '#281748', '#170c30'][row];
          at(ctx, h.x, y, s, 0, () => {
            if (h.up) {
              const sway = Math.sin(t * 4 + h.x) * 0.16;
              at(ctx, 62, 30, 1, sway, () => {
                stroke(ctx, [[0, 20], [10, -118]], 27, shade);
                if (row !== 1) {
                  rect(ctx, -8, -168, 34, 56, 6, '#dfe9ff', 3);
                  glow(ctx, 9, -142, 74, 'rgba(210,225,255,0.95)', 0.8 + Math.sin(t * 6 + i) * 0.2);
                } else disc(ctx, 10, -122, 17, shade);
              });
            }
            disc(ctx, 0, 0, 49, shade);
            shape(ctx, shade, () => ctx.roundRect(-82, 44, 164, 220, 66), 0);
            ctx.beginPath();
            ctx.arc(0, 0, 47, -2.5, -0.7);
            ctx.strokeStyle = 'rgba(255,190,240,0.55)';
            ctx.lineWidth = 5;
            ctx.stroke();
          });
        });
      })
    );
  });
};

// ---------- 5. teaching hours: study desk as days fly by ----------
export const night = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(528);
  const wall = layer(0.45, c => {
    c.fillStyle = vgrad(c, -80, 760, '#3b2a5c', '#5c3b66', '#7a4a5c');
    c.fillRect(-800, -80, 2600, 1030);
    for (let i = -8; i < 15; i++) stroke(c, [[-100 + i * 90, -80], [-100 + i * 90, 950]], 26, 'rgba(255,255,255,0.025)');
    c.clearRect(500, 80, 450, 390);
  });
  const towers = layer(0.3, c => skyline(c, 480, 60, 210, 25, '#28305c', '#ffd98a'));
  const frame = layer(0.45, c => {
    c.strokeStyle = '#f0dcc0';
    c.lineWidth = 24;
    c.strokeRect(500, 80, 450, 390);
    stroke(c, [[725, 80], [725, 470]], 13, '#f0dcc0');
    stroke(c, [[500, 275], [950, 275]], 13, '#f0dcc0');
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.strokeRect(487, 67, 476, 416);
    wood(c, 466, 478, 518, 28, '#f3dfc2', '#c9a77e', 2);
    [-1, 1].forEach(d => {
      const x = 725 + d * 262;
      for (let i = 0; i < 4; i++)
        shape(c, hgrad(c, x, x + 34, '#c8553d', '#f08a5d', '#b4452f'), () => c.roundRect(x - 58 + i * 28, 48, 31, 470, [0, 0, 14, 14]), 3);
    });
    stroke(c, [[395, 46], [1055, 46]], 12, '#8a5226');
  });
  const desk = layer(1.05, c => {
    wood(c, -800, 690, 2600, 260, '#a4602f', '#5c2f15', 5);
    wood(c, -800, 660, 2600, 44, '#d08b4c', '#94552a', 8);
    books(c, 960, 660, 5, 1);
    rect(c, 400, 590, 74, 72, [6, 6, 18, 18], '#e8f0f2', 5);
    c.beginPath();
    c.arc(480, 622, 19, -1.4, 1.4);
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.stroke();
    // lamp, kept low so the hours above stay readable
    c.translate(95, 655);
    c.scale(0.74, 0.74);
    c.translate(-95, -655);
    oval(c, 95, 655, 66, 15, '#c4242f', 5);
    stroke(c, [[95, 650], [58, 540], [150, 455]], 14, INK);
    stroke(c, [[95, 650], [58, 540], [150, 455]], 8, '#e8545c');
    shape(c, '#e23a3f', () => {
      c.moveTo(120, 420);
      c.lineTo(188, 440);
      c.lineTo(238, 525);
      c.lineTo(108, 505);
      c.closePath();
    }, 6);
  });
  return scene(7.5, f => {
    const { ctx, t, put, on } = f;
    // Days and nights race past the window.
    on(0.2, () => {
      const day = (t * 0.55) % 1;
      const light = clamp(Math.sin(day * TAU) * 1.6 * 0.5 + 0.5);
      ctx.fillStyle = vgrad(ctx, 60, 490, '#0d1440', '#33307a');
      ctx.fillRect(420, 40, 620, 470);
      for (let i = 0; i < 40; i++) disc(ctx, 440 + rnd(i) * 580, 60 + rnd(i + 5) * 330, 1.5 + rnd(i) * 3, '#fff');
      ctx.globalAlpha = light;
      ctx.fillStyle = vgrad(ctx, 60, 490, '#4fb3ea', '#ffe6b0');
      ctx.fillRect(420, 40, 620, 470);
      ctx.globalAlpha = 1;
      const body = (phase: number, color: string, r: number, halo: string) => {
        const a = (day + phase) * TAU;
        const x = 725 - Math.cos(a) * 250;
        const y = 430 - Math.sin(a) * 300;
        glow(ctx, x, y, 170, halo);
        disc(ctx, x, y, r, color);
      };
      body(0, '#fff1a8', 44, 'rgba(255,220,120,0.9)');
      body(0.5, '#f3f0dc', 36, 'rgba(180,190,255,0.7)');
    });
    on(0.3, () => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(440, 60, 580, 440);
      ctx.clip();
      towers.stamp(ctx);
      ctx.restore();
    });
    put(wall);
    put(frame);
    on(0.45, () => {
      // wall clock, hands whirling
      at(ctx, 265, 235, 1.05 * outBack(seg(t, 0.3, 0.6)), Math.sin(t * 20) * 0.012 * (1 - seg(t, 3, 1)), () => {
        disc(ctx, 8, 14, 152, 'rgba(0,0,0,0.3)');
        disc(ctx, 0, 0, 150, '#e23a3f', 7);
        disc(ctx, 0, 0, 122, '#fffaf0', 5);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          stroke(ctx, [[Math.sin(a) * 98, -Math.cos(a) * 98], [Math.sin(a) * 110, -Math.cos(a) * 110]], i % 3 ? 5 : 10, INK);
        }
        const spin = outCubic(seg(t, 0.8, 3.6)) * TAU * 16 + t * 0.1;
        stroke(ctx, [[0, 0], [Math.sin(spin / 12) * 58, -Math.cos(spin / 12) * 58]], 13, INK);
        stroke(ctx, [[0, 0], [Math.sin(spin) * 92, -Math.cos(spin) * 92]], 8, '#e23a3f');
        disc(ctx, 0, 0, 11, INK);
      });
    });
    on(0.95, () => {
      // pages of the calendar fly off
      for (let i = 0; i < 9; i++) {
        const p = ((t * 0.32 + i / 9) % 1);
        at(ctx, lerp(560, 1080, p) + Math.sin(p * 9 + i) * 40, lerp(650, 30, p) + rnd(i) * 120, 0.8, p * 7 + i, () => {
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.95;
          rect(ctx, -24, -29, 48, 58, 5, '#fffdf5', 3);
          ctx.fillStyle = '#e23a3f';
          ctx.fillRect(-23, -28, 46, 15);
          ctx.globalAlpha = 1;
        });
      }
    });
    on(0.95, () => hero(f, v, 715, 985, 1.12, [[0, 'read'], [2.6, 'think'], [5, 'teach']], { shadow: false }));
    props(f, v, [[455, 560, 0.62], [560, 345, 0.6], [900, 345, 0.6]], 1.6);
    put(desk);
    on(1.05, () => {
      glow(ctx, 160, 585, 270, 'rgba(255,205,110,0.75)', 0.85 + Math.sin(t * 7) * 0.04);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) ctx.lineTo(420 + i * 16 + Math.sin(k * 0.8 + t * 3 + i) * 8, 582 - k * 8);
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 6;
        ctx.stroke();
      }
    });
  }, 30);
};

// ---------- 6. biggest crowd: hot-air balloon ----------
export const balloon = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(528);
  const sky = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 900, '#1f6fd0', '#63b7f0', '#d8f3ff');
    c.fillRect(-800, -80, 2600, 1030);
  });
  const hills = layer(0.35, c => {
    skyline(c, 860, 90, 260, 71, '#9cc3e8');
    skyline(c, 880, 50, 180, 33, '#6d97cc', 'rgba(255,255,255,0.4)');
    for (let i = 0; i < 9; i++) block(c, -650 + i * 205, 960, 3, 2 + (i % 3), i);
    for (let i = 0; i < 20; i++) cityTree(c, -640 + i * 92, 930, 0.6, i * 6);
  });
  const clouds = layer(0.6, c => {
    cloud(c, 120, 640, 0.9, 2);
    cloud(c, 930, 560, 0.8, 19);
    cloud(c, 330, 250, 0.9, 36);
    cloud(c, -380, 660, 1, 66);
    cloud(c, -300, 60, 0.8, 58);
  });
  const nearClouds = layer(1.5, c => {
    cloud(c, 90, 850, 1.7, 5, '#fff', '#dcebf7');
    cloud(c, -420, 890, 1.8, 15, '#fff', '#dcebf7');
    cloud(c, 560, 905, 1.6, 44, '#fff', '#dcebf7');
    cloud(c, 980, 860, 1.7, 71, '#fff', '#dcebf7');
  });
  const envelope = layer(0, c => {
    const colors = ['#e23a3f', '#fff4dc', '#e23a3f', '#fff4dc', '#e23a3f', '#fff4dc', '#e23a3f'];
    c.save();
    c.beginPath();
    c.moveTo(700, 455);
    c.bezierCurveTo(560, 370, 505, 270, 505, 175);
    c.bezierCurveTo(505, 40, 595, -45, 710, -45);
    c.bezierCurveTo(825, -45, 915, 40, 915, 175);
    c.bezierCurveTo(915, 270, 860, 370, 720, 455);
    c.closePath();
    c.save();
    c.clip();
    colors.forEach((k, i) => {
      const e = (n: number) => 710 + Math.sin(((n - 3.5) / 3.5) * (Math.PI / 2)) * 215;
      shape(c, k, () => {
        c.moveTo(710, -60);
        c.quadraticCurveTo(e(i) * 1.0, 60, e(i), 190);
        c.quadraticCurveTo(e(i), 330, 710, 480);
        c.quadraticCurveTo(e(i + 1), 330, e(i + 1), 190);
        c.quadraticCurveTo(e(i + 1), 60, 710, -60);
      }, 3);
    });
    c.fillStyle = hgrad(c, 505, 915, 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)', 'rgba(90,0,20,0.38)');
    c.fillRect(480, -60, 460, 540);
    c.fillStyle = '#ffc93c';
    c.fillRect(480, 205, 460, 48);
    for (let i = 0; i < 9; i++) shape(c, '#c4242f', () => starPath(c, 530 + i * 46, 229, 15), 0);
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.stroke();
    c.restore();
  });
  const basket = layer(0, c => {
    rect(c, 565, 690, 290, 130, [10, 10, 40, 40], vgrad(c, 690, 820, '#d99a50', '#8a5424'), 6);
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < 12; i++) rect(c, 572 + i * 23.4, 712 + r * 20, 20, 15, 5, (r + i) % 2 ? '#c4823d' : '#e8b06a', 1.5);
    rect(c, 552, 676, 316, 28, 14, '#7a4520', 5);
  });
  return scene(7, f => {
    const { ctx, t, put, on } = f;
    const rise = outCubic(seg(t, 0.1, 3));
    put(sky);
    glow(ctx, 140, 60, 420, 'rgba(255,245,190,0.9)');
    ctx.save();
    ctx.translate(0, rise * 60);
    put(hills);
    ctx.restore();
    on(0.5, () => {
      ctx.translate(-t * 10, rise * 90);
      clouds.stamp(ctx);
    });
    birds(ctx, t, 330, '#2f4a6b');
    ctx.save();
    ctx.translate(Math.sin(t * 1.1) * 14 + 10, lerp(960, 10, rise) + Math.sin(t * 1.7) * 9);
    ctx.translate(710, 100);
    ctx.rotate(Math.sin(t * 1.3) * 0.022);
    ctx.translate(-710, -100);
    envelope.stamp(ctx);
    [[600, 415, 575], [820, 415, 845], [660, 447, 640], [760, 447, 780]].forEach(([a, y, b]) => stroke(ctx, [[a, y - 30], [b, 685]], 5, '#5a3418'));
    hero(f, v, 708, 858, 0.6, [[0, 'wave'], [3, 'cheer'], [5.4, 'wave']], { enter: null, shadow: false });
    basket.stamp(ctx);
    ctx.restore();
    on(1.2, () => {
      ctx.translate(0, rise * 125);
      nearClouds.stamp(ctx);
    });
    props(f, v, [[290, 190, 0.95], [400, 400, 0.85], [240, 560, 0.85]], 2);
  }, 24);
};

// ---------- 7. courses: the library ----------
export const library = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(528);
  const covers = ['#d8433b', '#2f6fc0', '#2e8b62', '#7e4aa8'];
  const shelf = layer(0.4, c => {
    c.fillStyle = vgrad(c, -80, 900, '#6b3d22', '#3e2012');
    c.fillRect(-800, -80, 2600, 1030);
    const spines = ['#b23a34', '#2f5f9e', '#d49a2f', '#2f7a58', '#6d4a94', '#c2653a', '#3f8c94', '#e6d3a8'];
    for (let r = 0; r < 5; r++) {
      const y = 100 + r * 165;
      c.fillStyle = vgrad(c, y - 160, y, '#24110a', '#3a1d10');
      c.fillRect(-800, y - 150, 2600, 150);
      let x = -690;
      for (let i = 0; x < 1130; i++) {
        const w = 22 + rnd(r * 50 + i) * 24;
        const h = 92 + rnd(r * 70 + i) * 42;
        const color = spines[Math.floor(rnd(r * 90 + i) * 8)];
        if (rnd(r * 31 + i) > 0.05) {
          rect(c, x, y - h, w, h, 3, hgrad(c, x, x + w, color, color), 2.5);
          c.fillStyle = 'rgba(255,255,255,0.22)';
          c.fillRect(x + 4, y - h + 3, 4, h - 6);
          c.fillStyle = 'rgba(255,225,150,0.7)';
          c.fillRect(x + 4, y - h + 18, w - 8, 4);
          c.fillRect(x + 4, y - 24, w - 8, 4);
        }
        x += w + 1;
      }
      wood(c, -800, y, 2600, 20, '#b0713c', '#7a4520', r);
    }
    [-670, 1010].forEach(x => wood(c, x - 10, -90, 34, 1050, '#a4632f', '#6a3916', 7));
    c.fillStyle = 'rgba(30,10,4,0.28)';
    c.fillRect(-800, -80, 2600, 1030);
  });
  const counter = layer(1, c => {
    c.fillStyle = vgrad(c, 720, 960, '#8a5230', '#4e2a16');
    c.fillRect(-800, 730, 2600, 240);
    stroke(c, [[-800, 730], [1800, 730]], 6, INK);
    oval(c, 800, 800, 330, 48, v.theme.colors[2], 5);
    oval(c, 800, 800, 290, 38, v.theme.colors[1], 0);
    books(c, 1010, 795, 5, 3);
  });
  const names = v.stats.uniqueCourses;
  return scene(7.5, f => {
    const { ctx, t, put, on } = f;
    put(shelf);
    on(0.4, () => {
      [170, 830].forEach((x, i) => glow(ctx, x, 60, 420, 'rgba(255,190,95,0.75)', 0.85 + Math.sin(t * 5 + i) * 0.05));
    });
    motes(ctx, t, 34, '#ffe9b0');
    put(counter);
    on(1, () =>
      hero(f, v, 790, 800, 1.02, [[0, 'walk'], [1.9, 'read']], {
        walk: [370, 2.1],
        held: () => {
          if (t < 2.4) return;
          const p = outBack(seg(t, 2.4, 0.45));
          at(ctx, 0, -346, p, 0, () => {
            rect(ctx, -66, -46, 132, 88, 6, v.theme.colors[1], 5);
            stroke(ctx, [[0, -44], [0, 40]], 5, INK);
            drawIcon(ctx, v.theme.icons[0], 32, -4, 0.46, 0, t);
            drawIcon(ctx, v.theme.icons[1], -32, -4, 0.46, 0, t);
          });
        },
      })
    );
    // Books fly off the shelf and turn to show their covers.
    names.slice(0, 4).forEach((name, i) => {
      const p = seg(t, 1.8 + i * 0.35, 1);
      if (p <= 0) return;
      const e = outBack(p);
      const x = lerp(100 + i * 220, i % 2 ? 402 : 182, outCubic(p));
      const y = lerp(120, i < 2 ? 330 : 590, e) + Math.sin(t * 2.2 + i * 1.4) * 9;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(lerp(1.4, (i % 2 ? 1 : -1) * 0.055, outCubic(p)) + Math.sin(t * 1.7 + i) * 0.02);
      ctx.scale(Math.max(0.06, Math.abs(Math.cos((1 - p) * Math.PI * 1.5))), 1);
      rect(ctx, -90, -98, 206, 238, 10, 'rgba(0,0,0,0.35)', 0);
      rect(ctx, -94, -112, 200, 232, 6, '#fff8e6', 4);
      rect(ctx, -102, -120, 200, 232, [4, 12, 12, 4], covers[i], 5);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(-100, -117, 20, 226);
      shape(ctx, 'rgba(0,0,0,0)', () => ctx.roundRect(-70, -104, 154, 200, 8), 3, 'rgba(255,225,150,0.8)');
      setFont(ctx, 31);
      const lines = wrap(ctx, name, 140).slice(0, 4);
      lines.forEach((l, k) => text(ctx, ellipsis(ctx, l, 215), 7, (k - (lines.length - 1) / 2) * 38 - 6, 31, '#fff', { max: 142 }));
      ctx.restore();
    });
  });
};

// ---------- 8. rating: rooftop under the stars ----------
export const rooftop = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(528);
  const sky = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 700, '#0b1038', '#2a2570', '#8a4a94', '#f08a7a');
    c.fillRect(-800, -80, 2600, 1030);
    c.save();
    c.translate(500, 180);
    c.rotate(-0.35);
    for (let i = 0; i < 420; i++) disc(c, (rnd(i) - 0.5) * 1500, (rnd(i + 7) - 0.5) * (rnd(i + 3) * 260), rnd(i + 5) * 2.4, `rgba(255,255,255,${0.2 + rnd(i + 1) * 0.6})`);
    c.restore();
  });
  const city = layer(0.4, c => {
    [['#4a3478', 0], ['#2c2155', 1]].forEach(([color, r]) => {
      for (let i = 0; i < 19; i++) {
        const w = 74 + rnd(i + (r as number) * 40) * 60;
        const h = 110 + rnd(i * 3 + (r as number) * 60) * 190 - (r as number) * 50;
        const x = -690 + i * 100;
        const y = 720 - h;
        c.fillStyle = color as string;
        c.fillRect(x, y, w, h + 200);
        if (rnd(i + 8) > 0.6) c.fillRect(x + w * 0.4, y - 40, 5, 40);
        for (let a = 0; a < Math.floor(w / 24) - 0; a++)
          for (let b = 0; b < Math.floor(h / 30); b++)
            if (rnd(i * 77 + a * 13 + b * 7 + (r as number)) > 0.45) {
              c.fillStyle = rnd(a + b * 3 + i) > 0.3 ? '#ffd98a' : '#9fc9ff';
              c.fillRect(x + 8 + a * 24, y + 12 + b * 30, 11, 15);
            }
      }
    });
  });
  const wall = layer(1.05, c => {
    c.fillStyle = vgrad(c, 690, 940, '#c0704e', '#7a3a2c');
    c.fillRect(-800, 690, 2600, 260);
    for (let r = 0; r < 7; r++) for (let i = -7; i < 16; i++) rect(c, -140 + i * 84 + (r % 2) * 42, 712 + r * 36, 80, 32, 4, rnd(r * 20 + i) > 0.5 ? '#b9664a' : '#a85a40', 2.5);
    rect(c, -800, 664, 2600, 44, 8, vgrad(c, 664, 708, '#f0c79a', '#b98058'), 5);
    [110, 975].forEach((x, i) => {
      foliage(c, x, 575, 74, 58, 21 + i * 30, LEAF_DARK);
      for (let k = 0; k < 7; k++) disc(c, x - 50 + rnd(k + i * 9) * 100, 545 + rnd(k + 5) * 56, 9, i ? '#ff8ac2' : '#ffc93c', 2);
      shape(c, vgrad(c, 610, 670, '#d9683c', '#9a4022'), () => {
        c.moveTo(x - 46, 610);
        c.lineTo(x + 46, 610);
        c.lineTo(x + 34, 668);
        c.lineTo(x - 34, 668);
        c.closePath();
      });
    });
  });
  const value = Math.min(5, v.stats.averageRating);
  return scene(7.5, f => {
    const { ctx, t, put, on } = f;
    put(sky);
    on(0.12, () => {
      for (let i = 0; i < 90; i++) {
        ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * (0.8 + rnd(i)) + i));
        disc(ctx, rnd(i) * 1800 - 670, rnd(i + 44) * 420 - 40, 1.5 + rnd(i + 2) * 3, '#fff');
      }
      ctx.globalAlpha = 1;
      glow(ctx, 110, 120, 220, 'rgba(255,245,200,0.7)');
      disc(ctx, 110, 120, 56, '#fdf3cf');
      disc(ctx, 92, 106, 11, '#eadcab');
      disc(ctx, 130, 138, 15, '#eadcab');
    });
    put(city);
    // Shooting stars land in the five slots.
    for (let i = 0; i < 5; i++) {
      const tx = 510 + (i - 2) * 178;
      const ty = 212 + Math.abs(i - 2) * 16;
      const start = 1 + i * 0.32;
      const lit = clamp(value - i);
      shape(ctx, 'rgba(255,255,255,0.13)', () => starPath(ctx, tx, ty, 78, 0.52), 4, 'rgba(255,255,255,0.4)');
      if (lit <= 0 || t < start) continue;
      const p = seg(t, start, 0.55);
      const x = lerp(tx + 520, tx, inOut(p));
      const y = lerp(ty - 560, ty, inOut(p));
      if (p < 1) {
        const g = ctx.createLinearGradient(x, y, x + 190, y - 205);
        g.addColorStop(0, 'rgba(255,225,130,0.9)');
        g.addColorStop(1, 'rgba(255,225,130,0)');
        shape(ctx, g, () => {
          ctx.moveTo(x - 30, y - 28);
          ctx.lineTo(x + 230, y - 245);
          ctx.lineTo(x + 30, y + 30);
        }, 0);
      }
      const land = seg(t, start + 0.5, 0.5);
      glow(ctx, x, y, 130, 'rgba(255,205,90,0.8)', 0.6 + Math.sin(t * 4 + i) * 0.15);
      at(ctx, x, y, 1 + Math.sin(land * Math.PI) * 0.35, (1 - p) * 5 + Math.sin(t * 2 + i) * 0.04, () => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-84, -90, 168 * lit, 180);
        ctx.clip();
        shape(ctx, vgrad(ctx, -78, 78, '#fff0a0', '#ffc52e', '#f09a14'), () => starPath(ctx, 0, 0, 78, 0.52), 6);
        ctx.restore();
      });
    }
    on(0.95, () => hero(f, v, 650, 925, 0.98, value >= 4 ? [[0, 'wave'], [2.6, 'cheer'], [5.2, 'thanks']] : [[0, 'wave'], [2.6, 'thanks']], { shadow: false }));
    put(wall);
    // string lights
    on(0.8, () => {
      const y = (x: number) => 40 + Math.sin(((x + 120) / 420) * Math.PI) ** 2 * 74;
      stroke(ctx, Array.from({ length: 63 }, (_, i) => [-690 + i * 30, y(-690 + i * 30)] as [number, number]), 5, '#1a1433');
      for (let i = 0; i < 28; i++) {
        const x = -684 + i * 66;
        const on2 = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.3);
        glow(ctx, x, y(x) + 18, 58, ['rgba(255,200,90,1)', 'rgba(255,120,140,1)', 'rgba(120,190,255,1)'][i % 3], on2);
        oval(ctx, x, y(x) + 16, 9, 13, ['#ffe08a', '#ff9fb0', '#a9d4ff'][i % 3], 2);
      }
    });
  });
};

const trophy = (ctx: Ctx, t: number) => {
  glow(ctx, 0, -110, 190, 'rgba(255,225,130,0.8)', 0.7 + Math.sin(t * 3) * 0.2);
  [-1, 1].forEach(d => {
    ctx.beginPath();
    ctx.arc(d * 56, -150, 30, 0, TAU);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 20;
    ctx.stroke();
    ctx.strokeStyle = '#f0a81e';
    ctx.lineWidth = 11;
    ctx.stroke();
  });
  shape(ctx, hgrad(ctx, -64, 64, '#fff0a8', '#ffc52e', '#d98612'), () => {
    ctx.moveTo(-66, -206);
    ctx.lineTo(66, -206);
    ctx.quadraticCurveTo(62, -82, 0, -72);
    ctx.quadraticCurveTo(-62, -82, -66, -206);
  }, 6);
  rect(ctx, -11, -78, 22, 40, 2, '#e09a20', 5);
  rect(ctx, -46, -42, 92, 42, 7, '#7a3a1c', 5);
  shape(ctx, '#fff', () => starPath(ctx, 0, -148, 28), 4);
};

// ---------- 9. finale: award stage ----------
export const award = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(528);
  const theatre = layer(0.35, c => {
    c.fillStyle = vgrad(c, -80, 700, '#3a0a1c', '#8e1730', '#d0433c');
    c.fillRect(-800, -80, 2600, 1030);
    for (let i = -10; i < 21; i++) {
      c.fillStyle = hgrad(c, -120 + i * 60, -60 + i * 60, 'rgba(60,0,16,0.75)', 'rgba(255,110,110,0.28)', 'rgba(60,0,16,0.75)');
      c.fillRect(-120 + i * 60, -80, 60, 760);
    }
    c.fillStyle = vgrad(c, 660, 950, '#e8a552', '#8a4a1e');
    c.fillRect(-800, 660, 2600, 300);
    stroke(c, [[-800, 660], [1800, 660]], 8, '#ffe0a0');
    // laurel arch
    for (let i = 0; i < 44; i++) {
      const a = Math.PI * (1.02 + (i / 43) * 0.96);
      const x = 510 + Math.cos(a) * 372;
      const y = 560 + Math.sin(a) * 432;
      [-1, 1].forEach(d => oval(c, x + Math.cos(a) * d * 17, y + Math.sin(a) * d * 17, 27, 11, d > 0 ? '#ffd76b' : '#e09a28', 3, a + Math.PI / 2 + d * 0.6));
    }
  });
  const front = layer(1, c => {
    shape(c, vgrad(c, 650, 900, '#fff0c0', '#f2b63c', '#b4761a'), () => {
      c.moveTo(270, 668);
      c.lineTo(750, 668);
      c.lineTo(800, 950);
      c.lineTo(220, 950);
      c.closePath();
    }, 7);
    rect(c, 240, 640, 540, 44, 10, vgrad(c, 640, 684, '#fff6d6', '#e8a838'), 6);
    shape(c, '#e23a3f', () => starPath(c, 510, 785, 66), 6);
  });
  return scene(9, f => {
    const { ctx, t, put, on } = f;
    put(theatre);
    on(0.4, () => {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + t * 0.14;
        shape(ctx, 'rgba(255,232,160,0.1)', () => {
          ctx.moveTo(510, 420);
          ctx.lineTo(510 + Math.cos(a) * 1000, 420 + Math.sin(a) * 1000);
          ctx.lineTo(510 + Math.cos(a + 0.2) * 1000, 420 + Math.sin(a + 0.2) * 1000);
        }, 0);
      }
      glow(ctx, 510, 400, 470, 'rgba(255,215,120,0.75)', 0.85 + Math.sin(t * 2) * 0.1);
      for (let i = 0; i < 24; i++) glow(ctx, rnd(i) * 1100 - 40, rnd(i + 6) * 560, 30 + rnd(i) * 50, 'rgba(255,220,150,0.7)', 0.3 + 0.4 * Math.abs(Math.sin(t + i)));
    });
    put(front);
    on(1, () =>
      hero(f, v, 510, 652, 0.63, [[0, 'wave'], [1.7, 'lift'], [6.6, 'thanks']], {
        held: () => {
          const p = spring(seg(t, 1.9, 0.8)) * (1 - seg(t, 6.5, 0.2));
          at(ctx, 0, -612, p * 0.85, Math.sin(t * 4) * 0.04, () => trophy(ctx, t));
        },
      })
    );
    on(1, () => {
      at(ctx, 195, 806, 1.05 * seg(t, 6.6, 0.3), 0, () => trophy(ctx, t));
      drawTenTen(ctx, v, 855, 755, 84, t, { hop: 74 });
    });
    // camera flashes
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.9 + rnd(i) * 3) % 1.6;
      if (p < 0.14) glow(ctx, rnd(i + Math.floor(t) * 3) * 1500 - 500, 560 + rnd(i + 9) * 260, 170, 'rgba(255,255,255,1)', 1 - p / 0.14);
    }
    ctx.save();
    ctx.translate(-528, 0);
    confetti(ctx, t - 1.7, SCENE_W, SCENE_H, 130);
    ctx.restore();
    slam(ctx, 'অভিনন্দন!', 510, 116, 90, t, 0.9, '#ffd23c', '#7a0f22', 800);
  }, 24);
};

const heart = (ctx: Ctx, r: number) => {
  ctx.moveTo(0, r);
  ctx.bezierCurveTo(-r * 1.7, -r * 0.1, -r * 0.9, -r * 1.35, 0, -r * 0.45);
  ctx.bezierCurveTo(r * 0.9, -r * 1.35, r * 1.7, -r * 0.1, 0, r);
};

// ---------- city windows light up as the lesson reaches them ----------
export const homes = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(0);
  let windows: Window[] = [];
  const sky = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 700, '#0d1446', '#2f3387', '#8a4f9a', '#ff9f80');
    c.fillRect(-800, -80, 2600, 1040);
    skyline(c, 700, 140, 380, 9, '#2b2e70', 'rgba(255,217,138,0.55)');
  });
  const front = layer(0.8, c => {
    windows = [[520, 4, 6, 1], [762, 3, 4, 2], [950, 4, 5, 3], [1192, 3, 3, 0], [1378, 4, 5, 1]].flatMap(([x, cols, floors, seed]) => block(c, x, 800, cols, floors, seed, true));
    c.fillStyle = '#20224a';
    c.fillRect(-800, 798, 2600, 180);
    for (let i = 0; i < 12; i++) foliage(c, 500 + i * 104, 806, 52, 34, i * 5, LEAF_DARK);
  });
  return scene(6.5, f => {
    const { ctx, t, put, on } = f;
    put(sky);
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.25 + 0.7 * Math.abs(Math.sin(t * (0.7 + rnd(i)) + i));
      disc(ctx, rnd(i) * 1600 - 20, rnd(i + 31) * 300, 1.5 + rnd(i + 2) * 2.6, '#fff');
    }
    ctx.globalAlpha = 1;
    put(front);
    on(0.8, () => {
      windows.forEach((w, i) => {
        const lit = seg(t, 1.6 + rnd(i * 3) * 3.4, 0.35);
        if (lit <= 0) return;
        ctx.globalAlpha = lit;
        rect(ctx, w.x, w.y, w.w, w.h, 2, ['#ffe08a', '#ffd06a', '#fff0b8'][i % 3], 3);
        // a student at some of the windows
        if (rnd(i + 9) > 0.55) {
          disc(ctx, w.x + w.w / 2, w.y + 17, 7, '#5a2f1c');
          shape(ctx, ['#d8404a', '#2f7de0', '#2e9a62'][i % 3], () => ctx.ellipse(w.x + w.w / 2, w.y + 32, 12, 9, 0, Math.PI, 0), 0);
        }
        ctx.globalAlpha = 1;
        if (i % 3 === 0) glow(ctx, w.x + w.w / 2, w.y + 16, 58, 'rgba(255,205,110,0.75)', lit);
      });
      // Pictures of the subject travel from the phone to the buildings.
      [[600, 470], [850, 580], [1060, 530], [1270, 640], [1460, 530]].forEach(([x, y], i) => {
        const pos = (p: number): [number, number] => [lerp(440, x, p), lerp(330, y, p) - Math.sin(p * Math.PI) * 150];
        const q = inOut(seg(t, 1.1 + i * 0.35, 0.9));
        if (q <= 0) return;
        ctx.setLineDash([4, 16]);
        ctx.lineDashOffset = -t * 40;
        stroke(ctx, Array.from({ length: 25 }, (_, n) => pos((n / 24) * q)), 5, 'rgba(255,232,160,0.7)');
        ctx.setLineDash([]);
        if (q < 1) drawIcon(ctx, v.theme.icons[i % 6], ...pos(q), 0.62, t, t);
      });
    });
    // The teacher, live on a giant phone.
    on(1, () => {
      const e = outBack(seg(t, 0.15, 0.8));
      at(ctx, 325, lerp(1500, 445, e), 1, -0.035 + Math.sin(t * 1.2) * 0.008, () => {
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.45 + i / 3) % 1;
          ctx.globalAlpha = (1 - p) * 0.5;
          shape(ctx, 'rgba(0,0,0,0)', () => ctx.roundRect(-205 - p * 90, -345 - p * 90, 410 + p * 180, 690 + p * 180, 60 + p * 60), 7, '#ffe08a');
        }
        ctx.globalAlpha = 1;
        rect(ctx, -193, -328, 410, 690, 54, 'rgba(0,0,0,0.35)', 0);
        rect(ctx, -205, -345, 410, 690, 54, '#1b1c2b', 7);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-184, -324, 368, 648, 38);
        ctx.clip();
        ctx.fillStyle = vgrad(ctx, -324, 324, v.theme.colors[0], v.theme.colors[1], v.theme.colors[2]);
        ctx.fillRect(-184, -324, 368, 648);
        glow(ctx, 0, -40, 330, 'rgba(255,255,255,0.45)');
        drawIcon(ctx, v.theme.icons[2], -116, -168, 0.7, Math.sin(t) * 0.1, t);
        drawIcon(ctx, v.theme.icons[3], 116, -186, 0.7, -Math.sin(t) * 0.1, t);
        hero(f, v, 0, 392, 0.93, [[0, 'wave'], [2.2, 'teach'], [5, 'wave']], { enter: 0.6, shadow: false });
        ctx.fillStyle = 'rgba(15,16,40,0.92)';
        ctx.fillRect(-184, 236, 368, 90);
        [-90, 0, 90].forEach((x, i) => disc(ctx, x, 278, 26, ['#ffffff33', '#ff2d3f', '#ffffff33'][i]));
        rect(ctx, -160, -296, 108, 44, 12, '#ff2d3f', 0);
        disc(ctx, -138, -274, 7, '#fff');
        text(ctx, 'LIVE', -92, -272, 28, '#fff');
        for (let i = 0; i < 7; i++) {
          const p = (t * 0.35 + i / 7) % 1;
          ctx.globalAlpha = Math.sin(p * Math.PI);
          at(ctx, 140 + Math.sin(p * 8 + i) * 22, lerp(230, -210, p), 0.8, Math.sin(t + i) * 0.3, () => shape(ctx, ['#ff5470', '#ffd23c', '#fff'][i % 3], () => heart(ctx, 20), 0));
        }
        ctx.globalAlpha = 1;
        ctx.restore();
        rect(ctx, -52, -340, 104, 26, 13, '#1b1c2b', 0);
      });
    });
    motes(ctx, t, 26, '#ffe9a0', 560, 1548, 420, 860);
  }, 26);
};

// ---------- a giant envelope full of thanks ----------
export const letters = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(264);
  const words = ['ধন্যবাদ', 'ভালোবাসা', 'শ্রদ্ধা', 'কৃতজ্ঞতা', 'অনুপ্রেরণা', 'শুভকামনা', 'সম্মান', 'দোয়া'];
  const papers = ['#fff8e1', '#ffe3ea', '#e3f3ff', '#e9f9df'];
  const inks = ['#c4242f', '#6b3fa0', '#2261b5', '#1f7a4a'];
  const spots = [[-60, 225], [185, 120], [835, 120], [1080, 225], [-65, 470], [165, 350], [855, 350], [1085, 470]];
  const sky = layer(0.12, c => {
    c.fillStyle = vgrad(c, -80, 900, '#ff8f8a', '#ffb98a', '#ffe0a8', '#fff3d6');
    c.fillRect(-800, -80, 2600, 1040);
    [[-120, 610, 1.3], [300, 700, 1.5], [800, 700, 1.5], [1200, 610, 1.3], [500, 610, 1.1]].forEach(([x, y, k], i) => cloud(c, x, y, k, i * 21, '#fff6ea', '#ffd2b8'));
  });
  const back = layer(0.95, c => {
    shape(c, vgrad(c, 380, 620, '#d9566a', '#a92f4a'), () => {
      c.moveTo(130, 610);
      c.lineTo(510, 330);
      c.lineTo(890, 610);
      c.closePath();
    }, 7);
    c.fillStyle = '#7d1f36';
    c.fillRect(134, 606, 752, 120);
  });
  const front = layer(0.95, c => {
    shape(c, vgrad(c, 600, 940, '#ff8a96', '#e2556b'), () => {
      c.moveTo(130, 606);
      c.lineTo(510, 790);
      c.lineTo(890, 606);
      c.lineTo(890, 960);
      c.lineTo(130, 960);
      c.closePath();
    }, 7);
    [[130, 1], [890, -1]].forEach(([x, d]) => stroke(c, [[x, 955], [x + d * 330, 730]], 6, 'rgba(110,20,45,0.5)'));
    disc(c, 510, 790, 62, '#ffc93c', 6);
    c.translate(510, 792);
    shape(c, '#e23a3f', () => heart(c, 32), 4);
  });
  return scene(6.5, f => {
    const { ctx, t, put, on } = f;
    put(sky);
    on(0.2, () => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * 0.08;
        shape(ctx, 'rgba(255,255,255,0.16)', () => {
          ctx.moveTo(510, 520);
          ctx.lineTo(510 + Math.cos(a) * 1300, 520 + Math.sin(a) * 1300);
          ctx.lineTo(510 + Math.cos(a + 0.18) * 1300, 520 + Math.sin(a + 0.18) * 1300);
        }, 0);
      }
      glow(ctx, 510, 480, 560, 'rgba(255,245,205,0.8)');
    });
    put(back);
    on(0.95, () => hero(f, v, 510, 948, 0.98, [[0, 'wave'], [1.6, 'teach'], [3.6, 'thanks']], { shadow: false }));
    // Notes burst out of the envelope and float around the teacher.
    on(1.1, () => {
      spots.forEach(([x, y], i) => {
        const p = seg(t, 1 + i * 0.22, 1);
        if (p <= 0) return;
        const e = outBack(p);
        at(ctx, lerp(510, x, e), lerp(640, y, e) - Math.sin(p * Math.PI) * 120 + Math.sin(t * 1.6 + i) * 12, lerp(0.2, 1, outCubic(p)), (1 - p) * 5 + Math.sin(t * 1.2 + i * 2) * 0.07 + (rnd(i) - 0.5) * 0.18, () => {
          rect(ctx, -104, -58, 220, 132, 10, 'rgba(120,40,30,0.25)', 0);
          rect(ctx, -110, -66, 220, 132, 10, papers[i % 4], 4);
          for (let k = 0; k < 2; k++) stroke(ctx, [[-84, 26 + k * 18], [k ? 30 : 84, 26 + k * 18]], 4, 'rgba(120,90,70,0.25)');
          text(ctx, words[i], 0, -16, 48, inks[i % 4], { max: 190 });
          at(ctx, 88, -58, 1, 0.3, () => shape(ctx, '#ff5470', () => heart(ctx, 17), 3));
        });
      });
    });
    put(front);
    on(1.3, () => {
      for (let i = 0; i < 26; i++) {
        const p = (t * (0.09 + rnd(i) * 0.08) + rnd(i + 40)) % 1;
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.95;
        at(ctx, rnd(i + 7) * 1700 - 340 + Math.sin(t + i) * 30, lerp(960, -60, p), 0.6 + rnd(i) * 0.9, Math.sin(t * 1.4 + i) * 0.4, () => shape(ctx, ['#ff5470', '#ffffff', '#ff9ab0', '#ffd23c'][i % 4], () => heart(ctx, 19), 0));
      }
      ctx.globalAlpha = 1;
    });
  }, 24);
};

// ---------- graduation: the students' future ----------
export const graduation = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(264);
  const sky = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 640, '#2f86d8', '#8fd0f5', '#fff0c4');
    c.fillRect(-800, -80, 2600, 1040);
    [[-160, 170, 1], [240, 90, 0.7], [850, 110, 0.8], [1230, 190, 1.1]].forEach(([x, y, k], i) => cloud(c, x, y, k, i * 13));
  });
  const campus = layer(0.4, c => {
    treeline(c, 600, 90, 23, '#4f8f62');
    rect(c, -60, 330, 1140, 330, 4, vgrad(c, 330, 660, '#f7e3bd', '#dcb884'));
    [-1, 1].forEach(d => {
      for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
        const x = 510 + d * (290 + i * 74);
        rect(c, x - 21, 380 + k * 125, 42, 74, [21, 21, 3, 3], '#5a86ad', 4);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(x - 14, 396 + k * 125, 8, 46);
      }
    });
    shape(c, vgrad(c, 190, 330, '#d9694c', '#a8412f'), () => {
      c.moveTo(210, 330);
      c.lineTo(510, 180);
      c.lineTo(810, 330);
      c.closePath();
    }, 6);
    disc(c, 510, 275, 32, '#fffaf0', 5);
    rect(c, 230, 326, 560, 30, 3, '#fff3d6');
    for (let i = 0; i < 6; i++) {
      const x = 258 + i * 101;
      rect(c, x - 18, 356, 36, 290, 4, hgrad(c, x - 18, x + 18, '#fffaf0', '#dcc7a0'), 4);
    }
    c.fillStyle = vgrad(c, 640, 960, '#8ac653', '#3f8a35');
    c.fillRect(-800, 645, 2600, 320);
    [-250, -140, 1160, 1280].forEach((x, i) => tree(c, x, 690, 0.95, i * 31));
  });
  const hedge = layer(1, c => {
    for (let i = 0; i < 11; i++) foliage(c, 180 + i * 66, 800, 78, 62, i * 7, ['#1c5230', '#3f8c3a', '#9ccc50']);
    for (let i = 0; i < 34; i++) disc(c, 150 + rnd(i) * 720, 765 + rnd(i + 5) * 80, 9, ['#fff', '#ff8ac2', '#ffc93c'][i % 3], 2);
    grass(c, -400, 1420, 905, 70, 480, 9, ['#2f6e2f', '#5aa03c', '#8fc64c']);
  });
  const grads = [-250, -110, 30, 990, 1130, 1270].map((x, i) => ({ x, y: 660 + (i % 2) * 34, skin: ['#c98a5e', '#a9693f', '#d9a077'][i % 3] }));
  const cap = (ctx: Ctx) => {
    rect(ctx, -34, -8, 68, 26, [2, 2, 14, 14], '#1c2350', 4);
    shape(ctx, '#2b3478', () => {
      ctx.moveTo(-66, -12);
      ctx.lineTo(0, -38);
      ctx.lineTo(66, -12);
      ctx.lineTo(0, 14);
      ctx.closePath();
    }, 4);
    stroke(ctx, [[0, -12], [46, 2], [46, 28]], 4, '#ffc93c');
    disc(ctx, 46, 32, 7, '#ffc93c', 2);
  };
  return scene(7, f => {
    const { ctx, t, put, on } = f;
    put(sky);
    glow(ctx, 510, 160, 620, 'rgba(255,245,200,0.75)');
    birds(ctx, t, 120);
    put(campus);
    // Banner across the front of the building
    on(0.45, () => {
      const p = outCubic(seg(t, 0.8, 0.8));
      at(ctx, 510, 130, p, Math.sin(t * 1.4) * 0.008, () => {
        rect(ctx, -470, -52, 952, 122, 20, 'rgba(0,0,0,0.25)', 0);
        rect(ctx, -478, -62, 956, 122, 20, vgrad(ctx, -62, 62, '#ff4b52', '#c4242f'), 6);
        text(ctx, 'আপনার আলোয় আলোকিত ওদের আগামী', 0, 3, 66, '#fff', { max: 890 });
      });
    });
    on(0.9, () => {
      grads.forEach((g, i) => {
        const appear = outBack(seg(t, 0.4 + i * 0.12, 0.6));
        const jump = Math.max(0, Math.sin(t * 5 + i * 1.3)) * 34 * seg(t, 2.2, 0.4);
        const y = lerp(1100, g.y, appear) - jump;
        [-1, 1].forEach(d => stroke(ctx, [[g.x + d * 44, y + 92], [g.x + d * 76, y + 20 - seg(t, 2.2, 0.3) * 40]], 32, INK));
        [-1, 1].forEach(d => {
          stroke(ctx, [[g.x + d * 44, y + 92], [g.x + d * 76, y + 20 - seg(t, 2.2, 0.3) * 40]], 24, '#2b3478');
          disc(ctx, g.x + d * 78, y + 6 - seg(t, 2.2, 0.3) * 40, 15, g.skin, 4);
        });
        shape(ctx, vgrad(ctx, y + 50, y + 300, '#38429a', '#1c2350'), () => {
          ctx.moveTo(g.x - 46, y + 62);
          ctx.quadraticCurveTo(g.x, y + 42, g.x + 46, y + 62);
          ctx.lineTo(g.x + 82, y + 330);
          ctx.lineTo(g.x - 82, y + 330);
          ctx.closePath();
        });
        stroke(ctx, [[g.x - 18, y + 58], [g.x - 12, y + 190]], 11, '#ffc93c');
        stroke(ctx, [[g.x + 18, y + 58], [g.x + 12, y + 190]], 11, '#ffc93c');
        if (i % 2) oval(ctx, g.x, y + 12, 55, 62, '#1d1512', 4);
        disc(ctx, g.x, y, 45, g.skin, 5);
        shape(ctx, '#1d1512', () => ctx.arc(g.x, y - 6, 47, Math.PI * 1.02, Math.PI * 1.98), 3);
        const blink = (t + i * 0.7) % 3 > 2.85 ? 1 : 6;
        [-1, 1].forEach(d => oval(ctx, g.x + d * 16, y + 4, 5, blink, INK));
        shape(ctx, '#fff', () => ctx.arc(g.x, y + 15, 15, 0.1, Math.PI - 0.1), 3);
        // Caps fly up, spin, and fall back again.
        const p = seg((t - 2.3) % 2.4, i * 0.07, 2.1);
        const up = t < 2.3 ? 0 : Math.sin(p * Math.PI);
        at(ctx, g.x + up * (i - 2.5) * 12, y - 44 - up * 440, 0.9, up ? p * TAU * (i % 2 ? 1 : -1) : 0, () => cap(ctx));
      });
    });
    on(1, () => hero(f, v, 510, 848, 0.98, [[0, 'wave'], [2.2, 'cheer'], [5, 'thanks']], { shadow: false }));
    put(hedge);
    ctx.save();
    ctx.translate(-264, 0);
    confetti(ctx, t - 2.3, SCENE_W, SCENE_H, 80);
    ctx.restore();
  }, 26);
};

// ---------- the subject's own world ----------
export const world = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(264);
  const [light, main, dark] = v.theme.colors;
  const back = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 940, dark, main, light);
    c.fillRect(-800, -80, 2600, 1040);
    for (let i = 0; i < 60; i++) disc(c, rnd(i) * 1800 - 390, rnd(i + 9) * 940 - 60, 3 + rnd(i + 2) * 26, 'rgba(255,255,255,0.06)');
    skyline(c, 860, 60, 230, 44, 'rgba(255,255,255,0.13)');
  });
  const dais = layer(1, c => {
    oval(c, 510, 838, 420, 66, 'rgba(10,8,35,0.35)');
    rect(c, 150, 782, 720, 44, 0, dark, 0);
    oval(c, 510, 826, 360, 52, dark, 6);
    oval(c, 510, 784, 360, 52, vgrad(c, 732, 836, '#ffffff', light), 6);
    oval(c, 510, 784, 300, 40, 'rgba(255,255,255,0.55)');
  });
  return scene(6.5, f => {
    const { ctx, t, put, on } = f;
    put(back);
    on(0.2, () => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * 0.13;
        shape(ctx, 'rgba(255,255,255,0.09)', () => {
          ctx.moveTo(510, 470);
          ctx.lineTo(510 + Math.cos(a) * 1300, 470 + Math.sin(a) * 1300);
          ctx.lineTo(510 + Math.cos(a + 0.19) * 1300, 470 + Math.sin(a + 0.19) * 1300);
        }, 0);
      }
      glow(ctx, 510, 480, 480, 'rgba(255,250,215,0.75)', 0.85 + Math.sin(t * 2.2) * 0.1);
    });
    // Small symbols drift upwards.
    for (let i = 0; i < 20; i++) {
      const p = (t * (0.05 + rnd(i) * 0.05) + rnd(i + 30)) % 1;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.4;
      drawIcon(ctx, v.theme.icons[i % 6], rnd(i + 4) * 1640 - 310, lerp(930, -40, p), 0.4, Math.sin(t + i) * 0.4, t, '#fff');
    }
    ctx.globalAlpha = 1;
    put(dais);
    // Large pictures circle the teacher, passing behind and then in front.
    const orbit = (front: boolean) =>
      v.theme.icons.forEach((name, i) => {
        const a = t * 0.62 + (i / 6) * TAU;
        const depth = Math.sin(a);
        if (depth > 0 !== front) return;
        const k = spring(seg(t, 0.7 + i * 0.16, 0.9)) * (1.12 + depth * 0.4);
        drawIcon(ctx, name, 510 + Math.cos(a) * 520, 505 + depth * 105 + Math.sin(t * 2 + i) * 12, k, Math.sin(t * 1.2 + i) * 0.12, t + i, ['#ffd23c', '#ff9fb0', '#a4ecff'][i % 3]);
      });
    on(0.95, () => {
      orbit(false);
      hero(f, v, 510, 796, 0.92, [[0, 'wave'], [2, 'teach'], [4.4, 'proud']]);
      orbit(true);
    });
    at(ctx, 510, lerp(-140, 118, outBack(seg(t, 1, 0.8))), 1, Math.sin(t * 1.5) * 0.008, () => {
      setFont(ctx, 66);
      const w = Math.min(1300, ctx.measureText(v.theme.praise).width + 130);
      rect(ctx, -w / 2 + 5, -48, w, 116, 58, 'rgba(10,8,35,0.35)', 0);
      rect(ctx, -w / 2, -58, w, 116, 58, vgrad(ctx, -58, 58, '#fff0a8', '#ffb92c'), 6);
      text(ctx, v.theme.praise, 0, 4, 66, '#5a2308', { max: 1190 });
    });
    motes(ctx, t, 30, '#fff', -260, 1280, 80, 860);
  }, 22);
};

// ---------- closing: fireworks over the city ----------
export const finale = (v: RecapView): SceneArt => {
  const { layer, scene } = stage(264);
  const sky = layer(0.1, c => {
    c.fillStyle = vgrad(c, -80, 760, '#060a2a', '#181d5e', '#50307f', '#c9607f');
    c.fillRect(-800, -80, 2600, 1040);
  });
  const city = layer(0.35, c => {
    skyline(c, 760, 110, 330, 17, '#252a66', 'rgba(255,217,138,0.6)');
    skyline(c, 780, 60, 210, 52, '#171a48', 'rgba(255,200,110,0.85)');
  });
  const roof = layer(1, c => {
    c.fillStyle = vgrad(c, 740, 960, '#6a4a86', '#33234f');
    c.fillRect(-800, 748, 2600, 220);
    stroke(c, [[-800, 748], [1800, 748]], 7, INK);
    for (let x = -800; x < 1800; x += 58) if (x < 190 || x > 780) rect(c, x, 672, 14, 78, 3, '#8a68aa', 4);
    rect(c, -800, 652, 1020, 24, 5, '#b08fd0', 5);
    rect(c, 800, 652, 1000, 24, 5, '#b08fd0', 5);
    [[-170, 1], [1180, 2]].forEach(([x, k]) => cityTree(c, x, 770, 0.85, k * 19));
  });
  const colors = ['#ffd23c', v.theme.colors[0], '#ff7a9a', '#8fe3ff', '#b6f58a'];
  return scene(7.5, f => {
    const { ctx, t, put, on } = f;
    put(sky);
    for (let i = 0; i < 80; i++) {
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * (0.6 + rnd(i)) + i));
      disc(ctx, rnd(i) * 1600 - 290, rnd(i + 17) * 480 - 20, 1.4 + rnd(i + 2) * 2.4, '#fff');
    }
    ctx.globalAlpha = 1;
    on(0.2, () => {
      for (let i = 0; i < 11; i++) {
        const age = (t + rnd(i) * 2.2 + 0.4) % 2.3;
        const n = Math.floor((t + rnd(i) * 2.2 + 0.4) / 2.3);
        // Keep to the sides, leaving the message clear.
        const side = i % 2 ? 1 : -1;
        const x = 510 + side * (420 + rnd(i * 7 + n * 3) * 330);
        const y = 110 + rnd(i * 5 + n * 9) * 330;
        const color = colors[(i + n) % 5];
        if (age < 0.6) {
          const p = age / 0.6;
          stroke(ctx, [[x, lerp(740, y, outCubic(p))], [x, lerp(780, y + 60, outCubic(p))]], 5, color);
          continue;
        }
        const p = (age - 0.6) / 1.7;
        const r = outCubic(p) * (120 + rnd(i + n) * 70);
        ctx.globalAlpha = 1 - p;
        glow(ctx, x, y, r * 1.5, color, 0.35);
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * TAU;
          const d = r * (k % 2 ? 1 : 0.62);
          const px = x + Math.cos(a) * d;
          const py = y + Math.sin(a) * d + p * p * 70;
          stroke(ctx, [[lerp(x, px, 0.78), lerp(y, py, 0.78)], [px, py]], 5, k % 2 ? color : '#fff');
        }
        ctx.globalAlpha = 1;
      }
    });
    put(city);
    put(roof);
    slam(ctx, 'ধন্যবাদ!', 510, 146, 140, t, 0.5, '#ffd23c', '#5a1230', 900);
    ctx.globalAlpha = seg(t, 1.2, 0.5);
    text(ctx, v.name, 510, 250, 68, '#fff', { max: 900, outline: 'rgba(10,10,50,0.8)', outlineWidth: 13 });
    ctx.globalAlpha = seg(t, 1.7, 0.5);
    text(ctx, '10 MINUTE SCHOOL', 510, 314, 34, '#ffd9dc', { outline: 'rgba(10,10,50,0.8)', outlineWidth: 9 });
    ctx.globalAlpha = 1;
    on(1, () => {
      hero(f, v, 510, 842, 0.76, [[0, 'wave'], [2.6, 'cheer'], [4.6, 'thanks']]);
      drawTenTen(ctx, v, 745, 782, 54, t, { hop: 44 });
    });
    props(f, v, [[255, 640, 0.75], [905, 560, 0.75]], 2.2);
    ctx.save();
    ctx.translate(-264, 0);
    confetti(ctx, t - 1.2, SCENE_W, SCENE_H, 70);
    ctx.restore();
  }, 20);
};
