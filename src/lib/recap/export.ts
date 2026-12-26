/** Turns a recap into an MP4, drawing every frame in turn so it is smooth however fast the computer is. */
import { HEIGHT, WIDTH, type Recap } from '../recap-video';

const AUDIO_BITRATE = 160_000;

type Options = {
  recap: Recap;
  sound: AudioBuffer | null;
  isCancelled: () => boolean;
  /** `slow` means the browser has no video encoder to offer, so the page is doing the work itself. */
  onProgress: (progress: number, slow: boolean) => void;
};
type Media = typeof import('mediabunny');

/** Let the page respond to clicks. A message is not slowed down in background tabs, unlike a timer. */
const breathe = () =>
  new Promise<void>(resolve => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

const makeCanvas = (forReading: boolean) => {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  return { canvas, ctx: canvas.getContext('2d', { alpha: false, willReadFrequently: forReading })! };
};

const addSound = async (media: Media, output: InstanceType<Media['Output']>, sound: AudioBuffer | null) => {
  if (!sound) return async () => {};
  const { AudioBufferSource, canEncodeAudio } = media;
  if (!(await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: sound.sampleRate, bitrate: AUDIO_BITRATE }))) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
    registerAacEncoder();
  }
  const track = new AudioBufferSource({ codec: 'aac', bitrate: AUDIO_BITRATE });
  output.addAudioTrack(track);
  return async () => {
    await track.add(sound);
    track.close();
  };
};

/** The browser's own encoder: fast, and smooth at 60 frames a second. Only offered on https and localhost. */
const encodeFast = async (media: Media, { recap, sound, isCancelled, onProgress }: Options) => {
  const FPS = 60;
  const bitrate = 7_000_000;
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output } = media;
  const { canvas, ctx } = makeCanvas(false);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat(), target });
  try {
    const source = new CanvasSource(canvas, { codec: 'avc', bitrate });
    output.addVideoTrack(source, { frameRate: FPS });
    const writeSound = await addSound(media, output, sound);
    await output.start();
    // Not awaited here: the sound is written alongside the pictures as they are drawn.
    const soundWritten = writeSound();
    soundWritten.catch(() => {});
    const frames = Math.round(recap.duration * FPS);
    for (let i = 0; i < frames; i++) {
      if (isCancelled()) {
        await output.cancel();
        return null;
      }
      recap.drawFrame(ctx, i / FPS);
      await source.add(i / FPS, 1 / FPS);
      if (i % 15 === 0) {
        onProgress(i / frames, false);
        await breathe();
      }
    }
    source.close();
    await soundWritten;
    await output.finalize();
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  }
  return new Blob([target.buffer!], { type: 'video/mp4' });
};

/** Our own encoder, for pages opened from a plain http address. Runs of frames are shared between workers. */
const encodeSlow = async (media: Media, { recap, sound, isCancelled, onProgress }: Options) => {
  const FPS = 30;
  /** Frames in each run. */
  const RUN = 15;
  /** Frames waiting at once, at 8 MB each. */
  const MAX_WAITING = 32;
  const { BlobSource, BufferTarget, EncodedPacketSink, EncodedVideoPacketSource, Input, MP4, Mp4OutputFormat, Output } = media;
  const { ctx } = makeCanvas(true);
  const frames = Math.round(recap.duration * FPS);
  const settings = { width: WIDTH, height: HEIGHT, frameRate: FPS, speed: 10, quantizationParameter: 30, groupOfPictures: RUN };
  const runs: Blob[] = [];
  let finished = 0;
  let failure: Error | null = null;
  let wake = () => {};
  const workers = Array.from({ length: Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) }, (_, w) => {
    const worker = new Worker('/encoder/worker.js');
    let next = w;
    worker.onmessage = ({ data }) => {
      if (data.error) failure = new Error(data.error);
      else finished += data.done;
      if (data.file) {
        runs[next] = new Blob([data.file]);
        next += workers.length;
      }
      wake();
    };
    worker.onerror = () => {
      failure = new Error('The video encoder could not be started.');
      wake();
    };
    return worker;
  });
  const waitUntil = async (ready: () => boolean) => {
    while (!ready() && !failure) await new Promise<void>(resolve => (wake = resolve));
    if (failure) throw failure;
  };
  try {
    for (let i = 0; i < frames; i++) {
      if (isCancelled()) return null;
      recap.drawFrame(ctx, i / FPS);
      const frame = ctx.getImageData(0, 0, WIDTH, HEIGHT).data.buffer;
      workers[Math.floor(i / RUN) % workers.length].postMessage({ settings, frame, end: i % RUN === RUN - 1 || i === frames - 1 }, [frame]);
      await waitUntil(() => i + 1 - finished < MAX_WAITING);
      if (i % 5 === 0) {
        onProgress(finished / frames, true);
        await breathe();
      }
    }
    await waitUntil(() => finished === frames);
  } finally {
    workers.forEach(w => w.terminate());
  }
  if (isCancelled()) return null;

  // Join the runs into one file and add the sound.
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat(), target });
  const source = new EncodedVideoPacketSource('avc');
  output.addVideoTrack(source, { frameRate: FPS });
  const writeSound = await addSound(media, output, sound);
  await output.start();
  const soundWritten = writeSound();
  soundWritten.catch(() => {});
  let n = 0;
  for (const run of runs) {
    const input = new Input({ source: new BlobSource(run), formats: [MP4] });
    const track = (await input.getPrimaryVideoTrack())!;
    const decoderConfig = (await track.getDecoderConfig()) ?? undefined;
    for await (const packet of new EncodedPacketSink(track).packets()) {
      await source.add(packet.clone({ timestamp: n / FPS, duration: 1 / FPS, sequenceNumber: n }), { decoderConfig });
      n++;
    }
  }
  source.close();
  await soundWritten;
  await output.finalize();
  return new Blob([target.buffer!], { type: 'video/mp4' });
};

/** Resolves to null if cancelled. */
export const exportVideo = async (options: Options): Promise<Blob | null> => {
  const media = await import('mediabunny');
  if (await media.canEncodeVideo('avc', { width: WIDTH, height: HEIGHT, bitrate: 7_000_000 })) {
    try {
      return await encodeFast(media, options);
    } catch (e) {
      // Some browsers claim support and then fail.
      console.warn('The built-in video encoder failed, so using our own.', e);
      if (options.isCancelled()) return null;
    }
  }
  return encodeSlow(media, options);
};
