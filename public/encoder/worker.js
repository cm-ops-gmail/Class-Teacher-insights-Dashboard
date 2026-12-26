/* Encodes short runs of frames to H.264 without using the browser's own encoder. See src/lib/recap/export.ts. */
importScripts('/encoder/h264-mp4-encoder.web.js');
let queue = Promise.resolve();
let encoder = null;
const handle = async ({ settings, frame, end }) => {
  if (!encoder) {
    encoder = await HME.createH264MP4Encoder();
    Object.assign(encoder, settings);
    encoder.initialize();
  }
  encoder.addFrameRgba(new Uint8Array(frame));
  if (!end) return postMessage({ done: 1 });
  encoder.finalize();
  const file = encoder.FS.readFile(encoder.outputFilename);
  encoder.FS.unlink(encoder.outputFilename);
  encoder.delete();
  encoder = null;
  postMessage({ done: 1, file }, [file.buffer]);
};
onmessage = ({ data }) => {
  queue = queue.then(() => handle(data)).catch(e => postMessage({ error: String((e && e.message) || e) }));
};
