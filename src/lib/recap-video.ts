/**
 * Teacher recap video: a full-screen illustrated story with stat cards and a Bangla narrator.
 * `prepareRecap` plans the scenes; `drawFrame` is then a pure function of time.
 */
import { clamp, Ctx, FONT, inOut, seg, TAU } from './recap/draw';
import {
  auditorium, award, balloon, classroom, finale, graduation, homes, letters, library, night, opening, rooftop, SCENE_SCALE, street, world,
  type SceneArt,
} from './recap/scenes';
import { CARD_WIDTH, drawCaption, drawCards, type CardSet, type StatCard } from './recap/cards';
import type { PlatformTotals, RecapStats, RecapView } from './recap/types';
import { roundHead, type Head } from './recap/figure';
import heads from './teacher-heads.json';
import type { Theme } from './recap/themes';
import { date as sayDate, decimal, line, number, phrase, sentence, timeline, year as sayYear, type Clip, type Sentence, type Spoken } from './recap/speech';

export type { PlatformTotals, RecapStats } from './recap/types';

export const WIDTH = 1920;
export const HEIGHT = 1080;
export const RECAP_FONT = FONT;
const SWIPE = 0.7;
/** Seconds into a scene when the narrator starts, and the quiet left after they finish. */
const VOICE_AT = 0.7;
const VOICE_TAIL = 1.1;

type Part = { art: SceneArt; spoken: Spoken; cards?: CardSet; start: number };
export type Recap = {
  duration: number;
  poster: number;
  /** When each narration clip starts, in seconds. */
  voice: (Clip & { start: number })[];
  drawFrame: (ctx: Ctx, seconds: number) => void;
};

const LEFT = 70;
const RIGHT = WIDTH - CARD_WIDTH - 70;

const driveId = (url?: string) => /\/d\/([\w-]+)/.exec(url ?? '')?.[1];
const HEADS = heads as unknown as Record<string, Pick<Head, 'chin' | 'face' | 'skin' | 'kind'>>;

/** Address of the ready-made head for this photo, if one has been made. */
export const headUrl = (imageUrl?: string) => {
  const id = driveId(imageUrl);
  return id && HEADS[id] ? `/teachers/${id}.webp` : null;
};

type PrepareInput = {
  stats: RecapStats;
  platform: PlatformTotals;
  year: string;
  theme: Theme;
  tenTen: HTMLImageElement | null;
  /** The teacher's cut-out head, from `headUrl`. */
  headImage: HTMLImageElement | null;
  photo: HTMLImageElement | null;
};

export const prepareRecap = ({ stats, platform, year, theme, tenTen, headImage, photo }: PrepareInput): Recap => {
  const num = (n: number, digits = 0) =>
    n.toLocaleString('bn-BD', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const digits = (s: string) => s.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[Number(d)]);
  const name = stats.name || 'Teacher';
  const ready = HEADS[driveId(stats.imageUrl) ?? ''];
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => Array.from(w)[0]).join('');
  const head: Head =
    headImage && ready ? { ...ready, image: headImage, width: headImage.naturalWidth, height: headImage.naturalHeight } : roundHead(photo, initials);
  const v: RecapView = { name, year, stats, platform, tenTen, num, digits, head, theme };

  const whole = (n: number) => num(Math.round(n));
  /** A share is only worth celebrating when it is not tiny. */
  const share = (part: number, total: number) => (total > 0 && part / total >= 0.01 ? num((part / total) * 100, 1) : null);
  const hours = stats.totalDuration.total / 60;
  const hourDigits = hours < 10 ? 1 : 0;
  const { classCount, avgAttendance, highestPeakAttendance: peak } = stats;
  const bothPlatforms = classCount.fb > 0 && classCount.app > 0;

  const parts: Part[] = [];
  /** `null` sentences are left out, for example when a number is too large to say. */
  const add = (says: (Sentence | null)[], art: SceneArt, cards?: CardSet) => {
    const spoken = timeline(says.filter(x => x !== null));
    art.duration = Math.max(art.duration, VOICE_AT + spoken.seconds + VOICE_TAIL);
    const last = parts[parts.length - 1];
    parts.push({ art, spoken, cards, start: last ? last.start + last.art.duration : 0 });
  };
  const course = stats.uniqueCourses.length;
  const hoursSaid = hourDigits ? decimal(hours, 1) : number(hours);

  add([line(`opening-${year}`) ?? line('opening')], opening(v));
  add([line('meet')], street(v));
  add([line(`subject-${theme.id}`)], world(v));

  const classShare = share(classCount.total, platform.classCount);
  add([
    sentence(0, phrase('classes'), number(classCount.total), phrase('class')),
    course ? sentence(1, phrase('courses'), number(course), phrase('course')) : null,
    hours > 0 ? sentence(course ? 2 : 1, phrase('taught'), hoursSaid, phrase('hoursAnd')) : null,
    line('classroom'),
  ], classroom(v), {
    x: LEFT,
    hero: { icon: 'classes', tone: 'red', label: `${digits(year)} সালে মোট ক্লাস`, value: classCount.total, format: whole, unit: 'টি' },
    small: [
      ...(stats.uniqueCourses.length ? [{ icon: 'book', tone: 'purple', label: 'কোর্স', value: stats.uniqueCourses.length, format: whole, unit: 'টি' } as StatCard] : []),
      ...(hours > 0 ? [{ icon: 'clock', tone: 'orange', label: 'পাঠদান', value: hours, format: n => num(n, hourDigits), unit: 'ঘণ্টা' } as StatCard] : []),
    ],
    praise: classShare ? `সব ক্লাসের ${classShare}% একাই আপনার!` : 'প্রতিটি ক্লাসই একেকটি অর্জন!',
  });

  if (classCount.total > 0) {
    const platforms: StatCard[] = [
      { icon: 'facebook', tone: 'blue', label: 'ফেসবুকে ক্লাস', value: classCount.fb, format: whole, unit: 'টি', bar: classCount.fb / classCount.total },
      { icon: 'app', tone: 'green', label: 'অ্যাপে ক্লাস', value: classCount.app, format: whole, unit: 'টি', bar: classCount.app / classCount.total },
    ];
    const used = platforms.filter(c => c.value! > 0).sort((a, b) => b.value! - a.value!);
    const at = (icon: StatCard['icon']) => used.findIndex(c => c.icon === icon);
    const says = bothPlatforms
      ? [
          sentence(at('facebook'), phrase('onFacebook'), number(classCount.fb), phrase('classAnd')),
          sentence(at('app'), phrase('onApp'), number(classCount.app), phrase('class')),
        ]
      : classCount.fb > 0
        ? [sentence(at('facebook'), phrase('onFacebook'), number(classCount.fb), phrase('class'))]
        : [sentence(at('app'), phrase('onAppOnly'), number(classCount.app), phrase('class'))];
    add([line('homes'), ...says], homes(v), {
      x: RIGHT,
      hero: bothPlatforms ? used[0] : { ...used[0], bar: undefined },
      small: used.slice(1).map(c => ({ ...c, bar: undefined })),
      praise: 'দূর থেকেও সবার আপন!',
    });
  }
  if (avgAttendance.total > 0) {
    const s = share(stats.totalAverageAttendance.total, platform.totalAverageAttendance);
    add([
      sentence(0, phrase('average'), number(avgAttendance.total), phrase('students')),
      bothPlatforms ? sentence(1, phrase('avgFacebook'), number(avgAttendance.fb), phrase('peopleAnd')) : null,
      bothPlatforms ? sentence(2, phrase('avgApp'), number(avgAttendance.app), phrase('people')) : null,
      line('auditorium'),
    ], auditorium(v), {
      x: LEFT,
      hero: { icon: 'people', tone: 'purple', label: 'প্রতি ক্লাসে গড়ে', value: avgAttendance.total, format: whole, unit: 'জন' },
      small: bothPlatforms
        ? [
            { icon: 'facebook', tone: 'blue', label: 'ফেসবুকে গড়ে', value: avgAttendance.fb, format: whole, unit: 'জন' },
            { icon: 'app', tone: 'green', label: 'অ্যাপে গড়ে', value: avgAttendance.app, format: whole, unit: 'জন' },
          ]
        : [],
      praise: s ? `মোট উপস্থিতির ${s}% আপনার ক্লাসে!` : 'শিক্ষার্থীদের আস্থার নাম, আপনি!',
    });
  }
  if (hours > 0) {
    const matches = Math.round(stats.totalDuration.total / 90);
    add([
      line('night'),
      sentence(0, phrase('taught'), hoursSaid, phrase('hoursAnd')),
      sentence(1, phrase('thatIs'), number(stats.totalDuration.total), phrase('minutes')),
    ], night(v), {
      x: LEFT,
      hero: { icon: 'clock', tone: 'orange', label: 'মোট পাঠদান', value: hours, format: n => num(n, hourDigits), unit: 'ঘণ্টা' },
      small: [{ icon: 'heart', tone: 'red', label: 'শিক্ষার্থীদের দিয়েছেন', value: stats.totalDuration.total, format: whole, unit: 'মিনিট' }],
      praise: matches >= 2 ? `প্রায় ${whole(matches)}টি ফুটবল ম্যাচের সমান!` : 'প্রতিটি মিনিট অমূল্য!',
    });
  }
  if (peak.total > 0) {
    const top = stats.highestAttendanceClass;
    const topCourse = top?.course || top?.subject;
    const day = top?.date ? new Date(top.date) : null;
    const known = day && !Number.isNaN(day.getTime()) ? day : null;
    const date = known ? known.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' }) : top?.date;
    add([
      line('balloon'),
      known ? sentence(topCourse ? 2 : 1, phrase('theDate'), sayDate(known), sayYear(known.getFullYear())) : null,
      sentence(0, phrase('together'), number(peak.total), phrase('justForYou')),
    ], balloon(v), {
      x: LEFT,
      hero: { icon: 'trophy', tone: 'red', label: 'এক ক্লাসে সর্বোচ্চ', value: peak.total, format: whole, unit: 'জন' },
      small: [
        ...(topCourse ? [{ icon: 'book', tone: 'blue', label: 'সেই ক্লাস', words: topCourse } as StatCard] : []),
        ...(date ? [{ icon: 'calendar', tone: 'orange', label: 'সেই দিন', words: date } as StatCard] : []),
      ],
      praise: 'এটাই আপনার জনপ্রিয়তা!',
    });
  }
  if (stats.uniqueCourses.length > 0) {
    add([sentence(0, phrase('courses'), number(course), phrase('course')), line('library')], library(v), {
      x: LEFT,
      hero: { icon: 'book', tone: 'green', label: 'যত কোর্স', value: stats.uniqueCourses.length, format: whole, unit: 'টি' },
      praise: 'জ্ঞানের ভাণ্ডার, আপনি!',
    });
  }
  if (stats.ratedClassesCount > 0) {
    const loved = stats.averageRating >= 4;
    add([
      sentence(0, phrase('rating'), decimal(stats.averageRating, 2)),
      sentence(1, phrase('ratedIn'), number(stats.ratedClassesCount), phrase('ratedClasses')),
      line(loved ? 'rooftop' : 'rooftopPlain'),
    ], rooftop(v), {
      x: LEFT,
      hero: { icon: 'star', tone: 'orange', label: 'গড় রেটিং', value: stats.averageRating, format: n => num(n, 2), unit: '/ ৫', bar: stats.averageRating / 5 },
      small: [{ icon: 'heart', tone: 'red', label: 'রেটিং পাওয়া ক্লাস', value: stats.ratedClassesCount, format: whole, unit: 'টি' }],
      praise: loved ? 'শিক্ষার্থীদের প্রিয় শিক্ষক!' : 'আপনার চেষ্টাই অনুপ্রেরণা!',
    });
  }
  add([line('letters')], letters(v));
  add([line('graduation')], graduation(v));
  add([
    classCount.total > 0 ? sentence(0, number(classCount.total), phrase('classAnd')) : null,
    hours > 0 ? sentence(1, hoursSaid, phrase('hoursAnd')) : null,
    avgAttendance.total > 0 ? sentence(2, phrase('average'), number(avgAttendance.total), phrase('students')) : null,
    stats.ratedClassesCount > 0
      ? sentence(3, phrase('rating'), decimal(stats.averageRating, 2))
      : peak.total > 0
        ? sentence(3, phrase('together'), number(peak.total), phrase('justForYou'))
        : null,
    line('award'),
  ], award(v), {
    x: LEFT,
    small: [
      { icon: 'classes', tone: 'red', label: 'ক্লাস', value: classCount.total, format: whole, unit: 'টি' },
      { icon: 'clock', tone: 'orange', label: 'পাঠদান', value: hours, format: n => num(n, hourDigits), unit: 'ঘণ্টা' },
      { icon: 'people', tone: 'purple', label: 'গড় উপস্থিতি', value: avgAttendance.total, format: whole, unit: 'জন' },
      stats.ratedClassesCount > 0
        ? { icon: 'star', tone: 'green', label: 'গড় রেটিং', value: stats.averageRating, format: n => num(n, 2) }
        : { icon: 'trophy', tone: 'green', label: 'সর্বোচ্চ উপস্থিতি', value: peak.total, format: whole, unit: 'জন' },
    ],
    praise: 'আপনি আমাদের গর্ব!',
  });
  add([line('closing')], finale(v));

  const last = parts[parts.length - 1];
  const duration = last.start + last.art.duration;

  const drawPart = (ctx: Ctx, part: Part, t: number) => {
    ctx.save();
    ctx.scale(SCENE_SCALE, SCENE_SCALE);
    part.art.draw(ctx, t);
    ctx.restore();
    // The cards already show the numbers being read, so only scenes without cards get captions.
    if (part.cards) drawCards(ctx, part.cards, t, part.spoken.cues, VOICE_AT);
    else part.spoken.captions.forEach(c => drawCaption(ctx, c.text, t - VOICE_AT - c.from, c.seconds, WIDTH));
  };

  let lastPainted = 0;

  return {
    duration,
    poster: parts[1].start + 6,
    voice: parts.flatMap(p => p.spoken.clips.map(c => ({ ...c, start: c.start + p.start + VOICE_AT }))),
    drawFrame: (ctx, seconds) => {
      const time = clamp(seconds, 0, duration);
      let i = parts.length - 1;
      while (i > 0 && time < parts[i].start) i--;
      const part = parts[i];
      const t = time - part.start;
      const swiping = i > 0 && t < SWIPE;
      // The preview canvas is smaller than the exported video.
      const scale = ctx.canvas.width / WIDTH;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.globalAlpha = 1;
      ctx.imageSmoothingQuality = 'high';
      if (!swiping) {
        drawPart(ctx, part, t);
        // Keep only this scene and the next in memory.
        parts.forEach((p, k) => (k < i || k > i + 1) && p.art.release());
        // Paint the next scene a layer at a time, spaced out so the picture never stutters.
        const slot = Math.floor(time * 4);
        if (t > 1.2 && slot !== lastPainted) {
          lastPainted = slot;
          parts[i + 1]?.art.prepare();
        }
      } else {
        // The next scene opens from a circle with a bright rim.
        const p = inOut(seg(t, 0, SWIPE));
        const r = p * 1130;
        drawPart(ctx, parts[i - 1], parts[i - 1].art.duration + t);
        ctx.save();
        ctx.beginPath();
        ctx.arc(WIDTH / 2, HEIGHT / 2, r, 0, TAU);
        ctx.clip();
        drawPart(ctx, part, t);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(WIDTH / 2, HEIGHT / 2, r, 0, TAU);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 26 * (1 - p) + 6;
        ctx.stroke();
      }
      const fade = 1 - Math.min(seg(time, 0, 0.5), 1 - seg(time, duration - 0.8, 0.8));
      if (fade > 0) {
        ctx.fillStyle = `rgba(6,8,24,${fade})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
    },
  };
};
