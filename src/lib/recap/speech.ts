/**
 * The narrator. Numbers and dates are built from ready-made recordings: `voice-bank.json` lists where
 * each one sits inside the packs in `/public/recap`.
 */
import bank from './voice-bank.json';

export type Clip = { file: string; at: number; seconds: number };
/** `card` is the stat card being read out: 0 is the large one, then the small ones in order. */
export type Sentence = { card: number | null; clips: Clip[]; text?: string };
export type Caption = { text: string; from: number; seconds: number };
export type Cue = { card: number; from: number; to: number };
export type Spoken = { seconds: number; cues: Cue[]; captions: Caption[]; clips: (Clip & { start: number })[] };

const PACKS = bank.packs as unknown as Record<string, [number, number][]>;
const LINES = bank.lines as Record<string, { text: string; seconds: number }>;
/** Pauses between joined recordings, and between sentences. */
const JOIN = 0.05;
const PAUSE = 0.32;

const pick = (pack: string, i: number): Clip | null => {
  const found = PACKS[pack]?.[i];
  return found ? { file: pack, at: found[0], seconds: found[1] } : null;
};
type Words = (Clip | null)[];

export const phrase = (id: keyof typeof bank.phrases): Words => [pick('phrases', bank.phrases[id])];

/** Whole numbers up to 99,99,999, said the Bangla way in lakhs and thousands. */
export const number = (value: number): Words => {
  const n = Math.round(value);
  if (n < 0 || n > 9_999_999) return [null];
  const lakhs = Math.floor(n / 100_000);
  const thousands = Math.floor((n % 100_000) / 1000);
  const rest = n % 1000;
  return [
    ...(lakhs ? [pick('lakhs', lakhs - 1)] : []),
    ...(thousands ? [pick('thousands', thousands - 1)] : []),
    ...(rest || n === 0 ? [pick(`n${Math.floor(rest / 50)}`, rest % 50)] : []),
  ];
};

/** Small numbers with one or two decimals, matching what the card shows. */
export const decimal = (value: number, digits: 1 | 2): Words => {
  const [whole, fraction] = value.toFixed(digits).split('.');
  if (Number(whole) > 9) return [null];
  return [pick('points', Number(whole)), digits === 2 ? pick('decimals', Number(fraction)) : pick('n0', Number(fraction))];
};

export const date = (d: Date): Words => [pick(`m${d.getMonth() + 1}`, d.getDate() - 1)];
/** Left unsaid if it was never recorded. */
export const year = (y: number): Words => {
  const clip = pick('years', bank.years.indexOf(y));
  return clip ? [clip] : [];
};

/** A sentence, or null if any part of it cannot be said. */
export const sentence = (card: number, ...words: Words[]): Sentence | null => {
  const clips = words.flat();
  return clips.every(c => c !== null) ? { card, clips } : null;
};

/** A fully recorded line. */
export const line = (id: string): Sentence | null => {
  const found = LINES[id];
  return found ? { card: null, text: found.text, clips: [{ file: `line-${id}`, at: 0, seconds: found.seconds }] } : null;
};

export const timeline = (says: Sentence[]): Spoken => {
  const spoken: Spoken = { seconds: 0, cues: [], captions: [], clips: [] };
  let t = 0;
  says.forEach(({ card, clips, text }, n) => {
    if (n) t += PAUSE;
    const from = t;
    clips.forEach((clip, i) => {
      if (i) t += JOIN;
      spoken.clips.push({ ...clip, start: t });
      t += clip.seconds;
    });
    if (card !== null) spoken.cues.push({ card, from, to: t });
    if (text) spoken.captions.push({ text, from, seconds: t - from });
  });
  spoken.seconds = t;
  return spoken;
};
