/**
 * The teacher as a cartoon: their own head on a drawn, jointed body.
 * Units: feet at (0, 0), about 630 tall. `figure` can be called with any pose at any time.
 */
import { clamp, Ctx, disc, hgrad, INK, inOut, lerp, oval, seg, setFont, shape, stroke, TAU, vgrad } from './draw';

type Pt = [number, number];
export type Head = {
  image: CanvasImageSource;
  width: number;
  height: number;
  /** Where the chin is in the image. */
  chin: Pt;
  /** Height of the face in the image, used to size every head alike. */
  face: number;
  skin: string;
  kind: 'short' | 'long' | 'hijab';
};
export type Outfit = 'polo' | 'coat' | 'blazer';
type Hand = 'open' | 'point' | 'fist' | 'relaxed';
type Pose = {
  l: Pt;
  r: Pt;
  lh: Hand;
  rh: Hand;
  feet?: [Pt, Pt];
  /** How far each foot is tipped onto its toes. */
  tip?: [number, number];
  /** -1 walking left, 0 facing the viewer, 1 walking right. */
  face?: number;
  tilt?: number;
  lean?: number;
  /** Jump height, feet included. */
  up?: number;
  /** Rise and fall of the body while the feet stay on the ground. */
  bob?: number;
};
export type PoseName = 'stand' | 'wave' | 'pointL' | 'pointR' | 'teach' | 'think' | 'cheer' | 'proud' | 'lift' | 'thanks' | 'read' | 'walk' | 'present';

const mirror = (p: Pose): Pose => ({ ...p, l: [-p.r[0], p.r[1]], r: [-p.l[0], p.l[1]], lh: p.rh, rh: p.lh, tilt: -(p.tilt ?? 0), lean: -(p.lean ?? 0) });
const POSES: Record<PoseName, (t: number) => Pose> = {
  stand: t => ({ l: [-104, -258], r: [104, -258], lh: 'relaxed', rh: 'relaxed', tilt: Math.sin(t * 1.6) * 0.03 }),
  wave: t => ({ l: [-92, -282], r: [148 + Math.sin(t * 9) * 26, -552], lh: 'fist', rh: 'open', tilt: 0.07 + Math.sin(t * 4.5) * 0.02, lean: 0.02 }),
  pointR: t => ({ l: [-92, -282], r: [228, -478 + Math.sin(t * 5) * 9], lh: 'fist', rh: 'point', tilt: 0.05, lean: 0.03 }),
  pointL: t => mirror(POSES.pointR(t)),
  teach: t => ({ l: [-158 + Math.sin(t * 3.1) * 14, -372 + Math.sin(t * 4.3) * 24], r: [160 + Math.sin(t * 2.7) * 14, -392 + Math.cos(t * 3.9) * 28], lh: 'open', rh: 'open', tilt: Math.sin(t * 2.2) * 0.05 }),
  think: t => ({ l: [22, -326], r: [40, -440], lh: 'fist', rh: 'fist', tilt: 0.09 + Math.sin(t * 1.8) * 0.03 }),
  cheer: t => ({ l: [-124, -566 - Math.sin(t * 9) * 14], r: [124, -566 + Math.sin(t * 9) * 14], lh: 'fist', rh: 'fist', up: (1 - Math.cos(t * 8)) * 15, tilt: Math.sin(t * 4.5) * 0.05 }),
  proud: t => ({ l: [-92, -284], r: [92, -284], lh: 'fist', rh: 'fist', tilt: Math.sin(t * 1.7) * 0.04 }),
  lift: t => ({ l: [-66, -580 + Math.sin(t * 4) * 5], r: [66, -580 + Math.sin(t * 4) * 5], lh: 'fist', rh: 'fist', tilt: Math.sin(t * 3) * 0.04 }),
  thanks: t => ({ l: [-13, -362], r: [13, -362], lh: 'relaxed', rh: 'relaxed', tilt: 0.06, lean: 0.02 + Math.sin(t * 1.8) * 0.015 }),
  read: t => ({ l: [-52, -342], r: [52, -342], lh: 'fist', rh: 'fist', tilt: Math.sin(t * 1.4) * 0.05 }),
  present: t => ({ l: [-196, -416 + Math.sin(t * 3) * 10], r: [92, -282], lh: 'open', rh: 'fist', tilt: -0.05, lean: -0.02 }),
  walk: () => walking(0, 1),
};

/** Ground covered by one full walking cycle (two steps), in figure units. */
export const STRIDE = 180;
const STEP = 54;
/** One foot through a cycle: 60% planted, moving back at exactly walking speed, then swinging forward. */
const step = (phase: number): { at: Pt; tip: number } => {
  const u = phase - Math.floor(phase);
  if (u < 0.6) return { at: [STEP - (2 * STEP * u) / 0.6, 0], tip: u < 0.1 ? -0.22 * (1 - u / 0.1) : 0.42 * inOut(seg(u, 0.44, 0.16)) };
  const s = (u - 0.6) / 0.4;
  const v = (-2 * STEP * 0.4) / 0.6;
  const x = (2 * s ** 3 - 3 * s ** 2 + 1) * -STEP + (s ** 3 - 2 * s ** 2 + s) * v + (3 * s ** 2 - 2 * s ** 3) * STEP + (s ** 3 - s ** 2) * v;
  return { at: [x, -18 * Math.sin(Math.PI * s) ** 2], tip: lerp(0.42, -0.22, inOut(s)) };
};
const walking = (phase: number, dir: number): Pose => {
  const a = step(phase);
  const b = step(phase + 0.5);
  const swing = Math.cos(phase * TAU);
  // Each hand keeps to its own side. The one swinging forward comes up and in, the other drops back and out.
  const hand = (side: number, k: number): Pt => [side * (94 - k * 22), -276 - k * 34];
  const pose: Pose = {
    l: hand(-1, -swing), r: hand(1, swing), lh: 'fist', rh: 'fist', feet: [a.at, b.at], tip: [a.tip, b.tip],
    face: 1, bob: -5 - Math.cos(phase * 2 * TAU) * 4, lean: 0.045, tilt: Math.sin(phase * 2 * TAU) * 0.014,
  };
  if (dir > 0) return pose;
  const flip = ([x, y]: Pt): Pt => [-x, y];
  return { ...mirror(pose), feet: [flip(b.at), flip(a.at)], tip: [b.tip, a.tip], face: -1 };
};
const mix = (a: Pt, b: Pt, p: number): Pt => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
const REST: [Pt, Pt] = [[-40, 0], [40, 0]];

/** Where the knee or elbow goes for a two-part limb. */
const joint = (from: Pt, to: Pt, a: number, b: number, side: number): Pt => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const d = clamp(Math.hypot(dx, dy), 1, a + b - 0.5);
  const along = (a * a - b * b + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, a * a - along * along)) * side;
  const l = Math.hypot(dx, dy) || 1;
  return [from[0] + (dx / l) * along - (dy / l) * off, from[1] + (dy / l) * along + (dx / l) * off];
};
/** A limb's centre line, with the knee or elbow rounded into a smooth bend. */
const bend = (from: Pt, mid: Pt, to: Pt, round = 0.55): Pt[] => {
  const a = mix(mid, from, round);
  const b = mix(mid, to, round);
  const curve = Array.from({ length: 11 }, (_, i) => mix(mix(a, mid, i / 10), mix(mid, b, i / 10), i / 10));
  return [from, mix(from, a, 0.5), ...curve, mix(b, to, 0.5), to];
};
/** The first `k` (0..1) of a line. */
const part = (pts: Pt[], k: number): Pt[] => pts.slice(0, Math.max(2, Math.round(pts.length * k)));
/** A soft tube that narrows from `w0` to `w1`. */
const tube = (ctx: Ctx, pts: Pt[], w0: number, w1: number, color: string, open = false) => {
  const n = pts.length - 1;
  const edge = pts.map((p, i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n, i + 1)];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    const w = lerp(w0, w1, i / n) / 2;
    return [p[0], p[1], (-(by - ay) / l) * w, ((bx - ax) / l) * w];
  });
  ctx.beginPath();
  edge.forEach(([x, y, dx, dy]) => ctx.lineTo(x + dx, y + dy));
  [...edge].reverse().forEach(([x, y, dx, dy]) => ctx.lineTo(x - dx, y - dy));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  disc(ctx, pts[0][0], pts[0][1], w0 / 2, color);
  if (!open) disc(ctx, pts[n][0], pts[n][1], w1 / 2, color);
};
const limb = (ctx: Ctx, pts: Pt[], w0: number, w1: number, fill: string, light?: string) => {
  tube(ctx, pts, w0 + 9, w1 + 9, INK);
  tube(ctx, pts, w0, w1, fill);
  if (light) stroke(ctx, pts.slice(1, -1).map(([x, y]) => [x - w1 * 0.2, y - 2] as Pt), w1 * 0.26, light);
};

const drawHand = (ctx: Ctx, [x, y]: Pt, angle: number, kind: Hand, skin: string, side: number) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const fingers: Pt[][] =
    kind === 'open'
      ? [-0.52, -0.17, 0.17, 0.5].map(a => [[8, a * 20], [35 * Math.cos(a), 36 * Math.sin(a)]] as Pt[]).concat([[[2, -9 * side], [10, -28 * side]]])
      : kind === 'point'
        ? [[[6, -5], [42, -6]], [[4, 6], [18, 8]], [[2, -10 * side], [12, -19 * side]]]
        : kind === 'fist'
          ? [[[5, -9], [9, -9]], [[7, 0], [11, 0]], [[5, 9], [9, 9]]]
          : [[[4, -5], [25, -5]], [[4, 5], [23, 6]], [[0, -10 * side], [13, -15 * side]]];
  const pass = (extra: number, color: string) => {
    disc(ctx, 0, 0, 16 + extra / 2, color);
    fingers.forEach(f => stroke(ctx, f, 11 + extra, color));
  };
  pass(8, INK);
  pass(0, skin);
  if (kind === 'fist') [-4.5, 4.5].forEach(k => stroke(ctx, [[6, k], [15, k]], 2.5, 'rgba(60,25,15,0.45)'));
  ctx.restore();
};

const CLOTHES = {
  polo: { body: ['#343a4d', '#1b1f2e'], sleeve: '#30364a', light: 'rgba(255,255,255,0.1)', legs: '#4b5470' },
  coat: { body: ['#ffffff', '#d5dfee'], sleeve: '#f6f9fd', light: 'rgba(255,255,255,0.9)', legs: '#37405c' },
  blazer: { body: ['#3a5fb0', '#22386f'], sleeve: '#3558a4', light: 'rgba(255,255,255,0.16)', legs: '#2b3148' },
} as const;

export type FigureOptions = {
  /** Poses with the second each begins, for example [[0, 'wave'], [3, 'teach']]. */
  plan: [number, PoseName][];
  outfit: Outfit;
  /** Drawn between the body and the hands, for things being held. */
  held?: () => void;
  shadow?: boolean;
  /** Drives the walk by distance covered, so the feet never slide. One unit is two steps. */
  walk?: { phase: number; dir: number };
};

export const figure = (ctx: Ctx, head: Head, t: number, { plan, outfit, held, shadow, walk }: FigureOptions) => {
  const pose = (name: PoseName) => (name === 'walk' && walk ? walking(walk.phase, walk.dir) : POSES[name](t));
  let k = plan.length - 1;
  while (k > 0 && t < plan[k][0]) k--;
  const now = pose(plan[k][1]);
  const old = k > 0 ? pose(plan[k - 1][1]) : now;
  const p = k > 0 ? inOut(seg(t, plan[k][0], 0.75)) : 1;
  const num = (key: 'tilt' | 'lean' | 'up' | 'bob' | 'face') => lerp(old[key] ?? 0, now[key] ?? 0, p);
  const up = num('up');
  const face = num('face');
  const turn = Math.abs(face);
  const breathe = Math.sin(t * 2.1) * 2.4;
  // Standing still, the weight shifts gently from one leg to the other.
  const sway = Math.sin(t * 1.25) * 5 * (1 - turn);
  const bob = num('bob');
  const feet = [0, 1].map(i => mix((old.feet ?? REST)[i], (now.feet ?? REST)[i], p)) as [Pt, Pt];
  const c = CLOTHES[outfit];
  const tunic = head.kind !== 'short';
  const long = outfit === 'coat' ? 118 : tunic ? 96 : 0;

  if (shadow !== false) oval(ctx, 0, 6, 112 - up * 0.7, 15, 'rgba(10,10,30,0.3)');
  ctx.save();
  ctx.translate(0, -up);

  // legs: the hips move with the body, the feet stay where they are planted. The far leg goes first, in shade.
  (face > 0 ? [1, 0] : [0, 1]).forEach((i, order) => {
    const side = i ? 1 : -1;
    const [x, y] = feet[i];
    const tip = lerp(old.tip?.[i] ?? 0, now.tip?.[i] ?? 0, p);
    const d = lerp(side * 0.72, Math.sign(face) || side, turn);
    const dir = Math.sign(d) || side;
    // Tipping lifts the heel around the toes.
    const ankle: Pt = [x + dir * Math.max(0, tip) * 16, y - 34 - Math.max(0, tip) * 34];
    const hip: Pt = [side * lerp(27, 9, turn) + sway, -240 - bob];
    // A leg carrying weight is almost straight. Only the one in the air bends at the knee.
    const half = Math.hypot(ankle[0] - hip[0], ankle[1] - hip[1]) / 2;
    const raised = clamp(-y / 14, 0, 1);
    const length = Math.max(half * 1.003, lerp(half * 1.003, 110, raised * turn));
    const knee = mix(joint(hip, ankle, length, length, side * -0.4), joint(hip, ankle, length, length, face < 0 ? 1 : -1), turn);
    const line = bend(hip, knee, ankle, 0.24);
    const wide = lerp(54, 50, turn);
    tube(ctx, line, wide + 9, 47, INK, true);

    ctx.save();
    ctx.translate(x + dir * lerp(20, 30, turn), y);
    ctx.scale(Math.abs(d) < 0.2 ? 0.2 * dir : d, 1);
    ctx.rotate(tip);
    shape(ctx, '#20222e', () => {
      ctx.moveTo(-54, 0);
      ctx.bezierCurveTo(-60, -34, -52, -46, -34, -46);
      ctx.bezierCurveTo(-14, -46, -6, -28, 12, -20);
      ctx.bezierCurveTo(26, -13, 24, 0, 12, 0);
      ctx.closePath();
    }, 5);
    stroke(ctx, [[-50, -2], [13, -2]], 6, '#f4f4f8');
    ctx.restore();

    tube(ctx, line, wide, 38, c.legs, true);
    if (order === 0 && turn > 0.01) tube(ctx, line, wide, 38, `rgba(8,10,30,${0.3 * turn})`, true);
    else stroke(ctx, line.slice(1, -1).map(([a, b]) => [a - 9, b] as Pt), 9, 'rgba(255,255,255,0.1)');
    // trouser hem
    const [qx, qy] = line[line.length - 2];
    const l = Math.hypot(ankle[0] - qx, ankle[1] - qy) || 1;
    const nx = (-(ankle[1] - qy) / l) * 21;
    const ny = ((ankle[0] - qx) / l) * 21;
    stroke(ctx, [[ankle[0] - nx, ankle[1] - ny], [ankle[0] + nx, ankle[1] + ny]], 5, INK);
  });

  // upper body leans from the hips
  ctx.translate(sway, -240 - bob);
  ctx.rotate(num('lean') - sway * 0.002);
  ctx.scale(1 - turn * 0.07, 1);
  ctx.translate(0, 240 - breathe * 0.5);

  const drawHead = () => {
    const s = 144 / head.face;
    ctx.save();
    ctx.translate(0, -462);
    ctx.rotate(num('tilt') + sway * 0.004);
    ctx.drawImage(head.image, -head.chin[0] * s, -head.chin[1] * s + 4, head.width * s, head.height * s);
    ctx.restore();
  };
  const neck = () => limb(ctx, [[0, -484], [0, -432]], 44, 48, head.skin);
  const shoulders: [Pt, Pt] = [[-70, -412], [70, -412]];

  if (head.kind !== 'long') neck();
  if (head.kind === 'long') drawHead();

  const torso = () => {
    ctx.moveTo(-34, -446);
    ctx.quadraticCurveTo(-88, -440, -92, -398);
    ctx.quadraticCurveTo(-74, -320, -66, -228 + long * 0.2);
    ctx.lineTo(-68 - long * 0.12, -226 + long);
    ctx.quadraticCurveTo(0, -212 + long, 68 + long * 0.12, -226 + long);
    ctx.lineTo(66, -228 + long * 0.2);
    ctx.quadraticCurveTo(74, -320, 92, -398);
    ctx.quadraticCurveTo(88, -440, 34, -446);
    ctx.quadraticCurveTo(0, -428, -34, -446);
  };
  shape(ctx, vgrad(ctx, -446, -220 + long, c.body[0], c.body[1]), torso, 6);
  ctx.save();
  ctx.beginPath();
  torso();
  ctx.clip();
  ctx.fillStyle = hgrad(ctx, -95, 95, 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0)', 'rgba(0,0,20,0.26)');
  ctx.fillRect(-110, -460, 220, 400);
  if (outfit === 'polo') {
    stroke(ctx, [[0, -430], [0, -352]], 3.5, 'rgba(0,0,0,0.5)');
    [-412, -386, -360].forEach(y => disc(ctx, 0, y, 3.6, '#dfe5f2'));
    setFont(ctx, 17, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff4b58';
    ctx.fillText('10', 34, -372);
    ctx.fillStyle = '#fff';
    ctx.fillText('MS', 55, -372);
  } else {
    // shirt showing between the lapels
    shape(ctx, outfit === 'coat' ? '#5b8fd6' : '#ffffff', () => {
      ctx.moveTo(-31, -450);
      ctx.lineTo(31, -450);
      ctx.lineTo(7, -318);
      ctx.lineTo(-7, -318);
      ctx.closePath();
    }, 4);
    [-1, 1].forEach(d =>
      shape(ctx, outfit === 'coat' ? '#f4f8fe' : '#2f4f98', () => {
        ctx.moveTo(d * 28, -452);
        ctx.lineTo(d * 54, -404);
        ctx.lineTo(d * 38, -390);
        ctx.lineTo(d * 3, -312);
        ctx.closePath();
      }, 4)
    );
    stroke(ctx, [[0, -314], [0, -100]], 4, 'rgba(20,25,50,0.5)');
    [-296, -262].forEach(y => disc(ctx, 9, y, 4.5, outfit === 'coat' ? '#9fb0c8' : '#e8c35a'));
    shape(ctx, 'rgba(255,255,255,0.12)', () => ctx.roundRect(30, -352, 34, 36, 4), 3, 'rgba(20,25,50,0.55)');
    stroke(ctx, [[40, -362], [40, -336]], 5, '#ff4b58');
    stroke(ctx, [[51, -362], [51, -336]], 5, '#2f6fc0');
  }
  [[-52, -262, -30, -250], [50, -270, 28, -256]].forEach(([a, b, d, e]) => stroke(ctx, [[a, b], [d, e]], 3.5, 'rgba(0,0,20,0.22)'));
  ctx.restore();
  if (outfit === 'polo' && head.kind !== 'hijab')
    [-1, 1].forEach(d =>
      shape(ctx, '#3d4459', () => {
        ctx.moveTo(d * 2, -424);
        ctx.lineTo(d * 26, -454);
        ctx.lineTo(d * 44, -440);
        ctx.lineTo(d * 26, -404);
        ctx.closePath();
      }, 4)
    );
  if (head.kind !== 'long') drawHead();

  held?.();

  // arms
  ([['l', 0, -1], ['r', 1, 1]] as const).forEach(([key, i, side]) => {
    const s = shoulders[i];
    const [hx, hy] = mix(old[key], now[key], p);
    // Hands travel along an arc, not a straight line.
    const arc = Math.sin(p * Math.PI) * (k > 0 ? 24 : 0);
    const hand: Pt = [hx + side * arc, hy];
    const reach = Math.hypot(hand[0] - s[0], hand[1] - s[1]);
    const h: Pt = reach > 176 ? [s[0] + ((hand[0] - s[0]) / reach) * 176, s[1] + ((hand[1] - s[1]) / reach) * 176] : hand;
    // The elbow can bend two ways. Favour the one pointing out and down, and pass smoothly between them.
    const [e1, e2] = [1, -1].map(d => joint(s, h, 92, 86, d));
    const lean = ((e1[0] - e2[0]) * side + (e1[1] - e2[1]) * 1.15) / (Math.hypot(e1[0] - e2[0], e1[1] - e2[1]) || 1);
    const e = mix(e2, e1, inOut(clamp(0.5 + lean * 1.8)));
    const a = Math.atan2(h[1] - e[1], h[0] - e[0]);
    const line = bend(s, e, h);
    if (outfit === 'polo') {
      limb(ctx, line, 34, 25, head.skin, 'rgba(255,255,255,0.16)');
      limb(ctx, part(line, head.kind === 'short' ? 0.42 : 0.86), 45, head.kind === 'short' ? 40 : 33, c.sleeve, c.light);
    } else {
      limb(ctx, line, 30, 25, head.skin);
      limb(ctx, part(line, 0.9), 45, 34, c.sleeve, c.light);
    }
    // Blend the sleeve into the shoulder.
    disc(ctx, s[0] - side * 9, s[1] + 3, 21, c.sleeve);
    drawHand(ctx, h, a, p > 0.5 ? (key === 'l' ? now.lh : now.rh) : key === 'l' ? old.lh : old.rh, head.skin, side);
  });
  ctx.restore();
};

/** A head for teachers whose photo has not been cut out: their photo in a circle, or their initials. */
export const roundHead = (photo: HTMLImageElement | null, initials: string): Head => {
  const size = 300;
  const image = document.createElement('canvas');
  image.width = image.height = size;
  const c = image.getContext('2d')!;
  const r = size / 2 - 7;
  disc(c, size / 2, size / 2, r, vgrad(c, 0, size, '#ffd28a', '#f3a55c'));
  c.save();
  c.beginPath();
  c.arc(size / 2, size / 2, r, 0, TAU);
  c.clip();
  if (photo) {
    const k = (size * 1.15) / Math.min(photo.naturalWidth, photo.naturalHeight);
    c.drawImage(photo, (size - photo.naturalWidth * k) / 2, -size * 0.02, photo.naturalWidth * k, photo.naturalHeight * k);
  } else {
    setFont(c, 118);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#5a2c12';
    c.fillText(initials, size / 2, size / 2 + 8);
  }
  c.restore();
  shape(c, 'rgba(0,0,0,0)', () => c.arc(size / 2, size / 2, r, 0, TAU), 10);
  return { image, width: size, height: size, chin: [size / 2, size - 14], face: 215, skin: '#d9a077', kind: 'short' };
};
