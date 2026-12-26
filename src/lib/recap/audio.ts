/** Mixes the narration clips and backing music into one soundtrack for a recap. */
import type { Recap } from '../recap-video';

const RATE = 48000;
const MUSIC = 0.34;
/** Music level while the narrator is speaking. */
const DUCKED = 0.11;

export const mixSoundtrack = async ({ duration, voice }: Pick<Recap, 'duration' | 'voice'>): Promise<AudioBuffer> => {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * RATE), RATE);
  const load = async (name: string) => {
    const response = await fetch(`/recap/${name}.m4a`);
    if (!response.ok) throw new Error(`Could not load ${name}.m4a`);
    return ctx.decodeAudioData(await response.arrayBuffer());
  };
  const files = [...new Set(['music', ...voice.map(v => v.file)])];
  const loaded = new Map(await Promise.all(files.map(async f => [f, await load(f)] as const)));

  const level = ctx.createGain();
  level.gain.setValueAtTime(MUSIC, 0);
  voice.forEach(({ start, seconds }, i) => {
    const end = start + seconds;
    // Stay quiet through the short gaps between words and sentences.
    if (!i || start - (voice[i - 1].start + voice[i - 1].seconds) > 0.6) level.gain.setTargetAtTime(DUCKED, Math.max(0, start - 0.25), 0.12);
    if (!voice[i + 1] || voice[i + 1].start - end > 0.6) level.gain.setTargetAtTime(MUSIC, end, 0.35);
  });
  const fade = ctx.createGain();
  fade.gain.setValueAtTime(0, 0);
  fade.gain.linearRampToValueAtTime(1, 0.6);
  fade.gain.setValueAtTime(1, duration - 2);
  fade.gain.linearRampToValueAtTime(0, duration);
  const backing = ctx.createBufferSource();
  backing.buffer = loaded.get('music')!;
  backing.loop = true;
  backing.connect(level).connect(fade).connect(ctx.destination);
  backing.start();

  const speech = ctx.createGain();
  speech.gain.value = 1.25;
  speech.connect(ctx.destination);
  voice.forEach(({ file, at, seconds, start }) => {
    const source = ctx.createBufferSource();
    source.buffer = loaded.get(file)!;
    source.connect(speech);
    // A little extra either side, because browsers differ slightly in where they start a file.
    const lead = Math.min(0.03, at);
    source.start(start - lead, at - lead, seconds + lead + 0.05);
  });
  return ctx.startRendering();
};
