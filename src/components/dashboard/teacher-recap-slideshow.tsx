import React, { useEffect, useRef, useState } from 'react';
import { BarChart, Clapperboard, Download, Maximize, Palette, Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useYear } from '@/contexts/year-context';
import {
  headUrl,
  HEIGHT,
  prepareRecap,
  RECAP_FONT,
  WIDTH,
  type PlatformTotals,
  type Recap,
  type RecapStats,
} from '@/lib/recap-video';
import { mixSoundtrack } from '@/lib/recap/audio';
import { exportVideo } from '@/lib/recap/export';
import { guessTheme, THEMES, type Theme } from '@/lib/recap/themes';

interface TeacherRecapSlideshowProps {
  stats: RecapStats;
  platformTotals: PlatformTotals;
  isOpen: boolean;
  onClose: () => void;
}

/** The live preview is drawn smaller so it plays smoothly; the download is always full size. */
const PREVIEW_SCALE = 2 / 3;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Video export needs a CORS-safe photo, so fall back to Next's same-origin image proxy. */
const loadTeacherPhoto = async (url?: string) =>
  url ? (await loadImage(url)) ?? (await loadImage(`/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`)) : null;

const SubjectPicker: React.FC<{ suggested: Theme; onPick: (theme: Theme) => void }> = ({ suggested, onPick }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
    {[suggested, ...THEMES.filter(t => t !== suggested)].map(theme => (
      <button
        key={theme.id}
        type="button"
        onClick={() => onPick(theme)}
        className="relative flex min-h-[104px] flex-col items-center justify-center gap-1 rounded-xl p-3 text-center text-white shadow transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
        style={{ background: `linear-gradient(140deg, ${theme.colors[1]}, ${theme.colors[2]})` }}
      >
        <span className="text-3xl" aria-hidden>{theme.emoji}</span>
        <span className="text-sm font-semibold leading-tight">{theme.en}</span>
        <span className="text-xs leading-tight text-white/85">{theme.bn}</span>
        {theme === suggested && theme.id !== 'general' && (
          <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-black">Suggested</span>
        )}
      </button>
    ))}
  </div>
);

const TeacherRecapSlideshow: React.FC<TeacherRecapSlideshowProps> = ({ stats, platformTotals, isOpen, onClose }) => {
  const { selectedYear } = useYear();
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [recap, setRecap] = useState<Recap | null>(null);
  const [sound, setSound] = useState<AudioBuffer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const [video, setVideo] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  /** Changes whenever the current export should be dropped. */
  const exportId = useRef(0);

  // Ask for the subject each time the dialog opens.
  useEffect(() => {
    if (isOpen) setTheme(null);
  }, [isOpen]);

  // Load the character and fonts, then paint the artwork, once a subject is chosen.
  useEffect(() => {
    if (!isOpen || !theme) return;
    let active = true;
    setRecap(null);
    setSound(null);
    setVideo(null);
    setProgress(null);
    setIsPlaying(false);
    setError('');
    const load = async () => {
      const headSrc = headUrl(stats.imageUrl);
      const fonts = [600, 800].map(weight => document.fonts.load(`${weight} 40px ${RECAP_FONT}`, 'অআ০১ Aa1').catch(() => []));
      const [tenTen, headImage] = await Promise.all([
        loadImage('/character/ten-ten-blink.png'),
        headSrc ? loadImage(headSrc) : null,
        Promise.all(fonts),
      ]);
      const photo = headImage ? null : await loadTeacherPhoto(stats.imageUrl);
      const next = prepareRecap({ stats, platform: platformTotals, year: selectedYear, theme, tenTen, headImage, photo });
      const mixed = await mixSoundtrack(next).catch(() => null);
      if (!active) return;
      if (!mixed) setError('The voice could not be loaded, so this recap will be silent.');
      setSound(mixed);
      setRecap(next);
    };
    load().catch(() => active && setError('The recap could not be prepared. Please close this window and try again.'));
    return () => {
      active = false;
      exportId.current++;
    };
  }, [isOpen, theme, stats, platformTotals, selectedYear]);

  // Show a still, or play the story.
  useEffect(() => {
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!ctx || !recap) return;
    if (!isPlaying) {
      recap.drawFrame(ctx, recap.poster);
      return;
    }
    // Follow the sound's own clock, so the pictures and the narrator never drift apart.
    const audio = new AudioContext();
    if (sound) {
      const source = audio.createBufferSource();
      source.buffer = sound;
      source.connect(audio.destination);
      source.start();
    }
    const start = audio.currentTime;
    let seconds = 0;
    let last = performance.now();
    let frame = requestAnimationFrame(function play(now) {
      // The sound's clock moves in small uneven steps, so glide along with it instead of copying it.
      if (audio.state === 'running') seconds += Math.max(0, now - last) / 1000;
      last = now;
      const drift = audio.currentTime - start - seconds;
      seconds = Math.max(0, seconds + (Math.abs(drift) > 0.2 ? drift : drift * 0.05));
      if (seconds >= recap.duration) return setIsPlaying(false);
      recap.drawFrame(ctx, seconds);
      frame = requestAnimationFrame(play);
    });
    return () => {
      cancelAnimationFrame(frame);
      audio.close();
    };
  }, [canvas, recap, sound, isPlaying]);

  const createVideo = async () => {
    if (!recap) return;
    const id = ++exportId.current;
    const isCancelled = () => exportId.current !== id;
    setIsPlaying(false);
    setVideo(null);
    setError('');
    setIsSlow(false);
    setProgress(0);
    try {
      const file = await exportVideo({
        recap,
        sound,
        isCancelled,
        onProgress: (p, slow) => {
          if (isCancelled()) return;
          setIsSlow(slow);
          setProgress(Math.floor(p * 100) / 100);
        },
      });
      if (file && !isCancelled()) setVideo(file);
    } catch (e) {
      if (!isCancelled()) setError(e instanceof Error ? e.message : 'The video could not be created.');
    } finally {
      if (!isCancelled()) setProgress(null);
    }
  };

  const playFullScreen = () => {
    canvas?.requestFullscreen().catch(() => {});
    setIsPlaying(true);
  };

  const downloadVideo = () => {
    if (!video || !theme) return;
    const url = URL.createObjectURL(video);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(stats.name || 'teacher').trim().replace(/\s+/g, '-').toLowerCase()}-${theme.id}-recap-${selectedYear}.mp4`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const isExporting = progress !== null;

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-h-[98vh] w-[96vw] max-w-[1500px] overflow-auto">
        <DialogHeader>
          <DialogTitle className="pr-6 text-xl">
            {selectedYear} Recap: {stats.name || 'Teacher'}
          </DialogTitle>
          <DialogDescription>
            {theme ? `${theme.en} theme. Play it here, or create a video to download and share.` : 'Choose a subject for the video theme.'}
          </DialogDescription>
        </DialogHeader>

        {!theme && <SubjectPicker suggested={guessTheme(stats.uniqueCourses)} onPick={setTheme} />}
        {theme && <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => setTheme(null)} disabled={isExporting} variant="outline" className="gap-2">
              <Palette className="h-4 w-4" />
              Change subject
            </Button>
            <Button onClick={() => setIsPlaying(p => !p)} disabled={!recap || isExporting} variant="secondary" className="gap-2">
              {isPlaying ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {!recap && !error ? 'Drawing the scenes...' : isPlaying ? 'Stop' : 'Play'}
            </Button>
            <Button onClick={playFullScreen} disabled={!recap || isExporting} variant="secondary" className="gap-2">
              <Maximize className="h-4 w-4" />
              Full screen
            </Button>
            {video ? (
              <Button onClick={downloadVideo} className="gap-2">
                <Download className="h-4 w-4" />
                Download MP4 ({(video.size / 1024 / 1024).toFixed(1)} MB)
              </Button>
            ) : (
              <Button onClick={createVideo} disabled={!recap || isExporting} className="gap-2">
                <Clapperboard className="h-4 w-4" />
                {isExporting ? `Creating video ${Math.round(progress * 100)}%` : 'Create video'}
              </Button>
            )}
          </div>
          {isExporting && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress * 100}%` }} />
            </div>
          )}
          {isExporting && isSlow && (
            <p className="text-center text-sm text-muted-foreground">
              This takes a few minutes on a plain http:// address. It is much faster on the https:// site or on localhost.
            </p>
          )}
          {error && <p className="text-center text-sm text-destructive">{error}</p>}
          <canvas
            ref={setCanvas}
            width={WIDTH * PREVIEW_SCALE}
            height={HEIGHT * PREVIEW_SCALE}
            className="mx-auto block h-auto max-h-[76vh] w-auto max-w-full rounded-xl bg-muted"
          />
        </div>}
      </DialogContent>
    </Dialog>
  );
};

export const RecapButton: React.FC<{ stats: RecapStats; platformTotals: PlatformTotals }> = ({ stats, platformTotals }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!stats || !platformTotals) {
    return null;
  }

  return (
    <>
      <Button onClick={() => setIsOpen(true)} className="gap-2 bg-gradient-to-r from-purple-600 via-pink-600 to-red-600" size="lg">
        <BarChart className="h-5 w-5" />
        Generate Performance Recap
      </Button>

      <TeacherRecapSlideshow stats={stats} platformTotals={platformTotals} isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
};

export default TeacherRecapSlideshow;
