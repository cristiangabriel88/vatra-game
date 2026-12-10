// Turns the raw recordings in /sounds into small, seamlessly looping Ogg Opus clips in src/audio/sounds.
// Needs ffmpeg on the PATH. Run with `npm run sounds`, or `npm run sounds -- steps-forest.ogg` to make only the clips named.
// A loop is cut as `len + fade` seconds; the extra tail is crossfaded over the head, so the clip's end runs
// straight into its start with no seam.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const RAW = join(ROOT, 'sounds');
const OUT = join(ROOT, 'src', 'audio', 'sounds');

interface Clip { src: string; out: string; start: number; len: number; fade?: number; kbps: number; target: number }
const CLIPS: Clip[] = [
  // start points picked from the steadiest stretch of each recording (no sudden swells at the seam)
  { src: 'fire.flac', out: 'fire.ogg', start: 2.8, len: 48, fade: 3, kbps: 80, target: -20 },
  { src: 'rain-1.flac', out: 'rain-forest.ogg', start: 167.2, len: 64, fade: 4, kbps: 80, target: -20 },
  { src: 'rain-2.flac', out: 'rain-roof.ogg', start: 141, len: 64, fade: 4, kbps: 80, target: -20 },
  { src: 'creak.flac', out: 'creak.ogg', start: 0, len: 2.97, kbps: 64, target: -20 },
  // an even stretch of walking through leaf litter; the game plays a few seconds of it from a random point
  { src: 'steps-1.flac', out: 'steps-forest.ogg', start: 12, len: 30, kbps: 48, target: -22 },
  { src: 'steps-2.flac', out: 'steps-forest-2.ogg', start: 0, len: 12.5, kbps: 48, target: -22 },
  { src: 'steps-3.flac', out: 'steps-forest-3.ogg', start: 5, len: 30, kbps: 48, target: -22 },
  { src: 'steps-4.flac', out: 'steps-forest-4.ogg', start: 0, len: 12.4, kbps: 48, target: -22 },
  { src: 'steps-5.flac', out: 'steps-forest-5.ogg', start: 30, len: 28, kbps: 48, target: -22 },
  // boards underfoot, indoors
  { src: 'steps-wood-1.flac', out: 'steps-wood-1.ogg', start: 0, len: 25, kbps: 48, target: -22 },
  { src: 'steps-wood-2.flac', out: 'steps-wood-2.ogg', start: 0, len: 7.4, kbps: 48, target: -22 },
  // night and day beds
  { src: 'crickets.flac', out: 'crickets.ogg', start: 2, len: 56, fade: 4, kbps: 64, target: -26 },
  { src: 'forest-day-1.flac', out: 'forest-day-1.ogg', start: 10, len: 50, fade: 4, kbps: 64, target: -26 },
  { src: 'forest-day-2.flac', out: 'forest-day-2.ogg', start: 10, len: 56, fade: 4, kbps: 64, target: -26 },
  { src: 'forest-night-2.flac', out: 'forest-night-1.ogg', start: 10, len: 50, fade: 4, kbps: 64, target: -26 },
  { src: 'forest-night-3.flac', out: 'forest-night-2.ogg', start: 0, len: 56, fade: 4, kbps: 64, target: -26 },
  // one-shots
  { src: 'knock-1.flac', out: 'knock-1.ogg', start: 1.4, len: 6.6, kbps: 64, target: -18 },
  { src: 'knock-2.flac', out: 'knock-2.ogg', start: 0, len: 1.15, kbps: 64, target: -18 },
  { src: 'dog-howl-1.flac', out: 'howl-1.ogg', start: 0, len: 3.55, kbps: 64, target: -20 },
  { src: 'dog-howl-2.flac', out: 'howl-2.ogg', start: 0, len: 2.85, kbps: 64, target: -20 },
  { src: 'dog-howl-3.flac', out: 'howl-3.ogg', start: 0, len: 3.55, kbps: 64, target: -20 },
  { src: 'door-open.flac', out: 'door.ogg', start: 0, len: 4.1, kbps: 64, target: -20 },
];

/** Integrated loudness (LUFS) and true peak (dBFS) of an input after the given filter. */
function measure(args: string[], filter: string): { I: number; peak: number } {
  const r = spawnSync('ffmpeg', ['-hide_banner', ...args, '-filter_complex', `${filter},ebur128=peak=true:framelog=quiet`, '-f', 'null', '-'], { encoding: 'utf8' });
  const tail = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(tail)?.[1]);
  const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(tail)?.[1]);
  if (!Number.isFinite(I) || !Number.isFinite(peak)) throw new Error(`could not measure:\n${r.stderr.slice(-800)}`);
  return { I, peak };
}

mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
for (const c of CLIPS) {
  if (only.length && !only.includes(c.out)) continue;
  const fade = c.fade ?? 0;
  const file = join(RAW, c.src);
  // the file is opened twice (tail, body) because asplit + acrossfade stalls inside ffmpeg
  const input = fade
    ? ['-ss', String(c.start + c.len), '-t', String(fade), '-i', file, '-ss', String(c.start), '-t', String(c.len), '-i', file]
    : ['-ss', String(c.start), '-t', String(c.len), '-i', file];
  const shape = fade
    ? `[0:a]asetpts=PTS-STARTPTS,aresample=48000[tail];[1:a]asetpts=PTS-STARTPTS,aresample=48000[body];[tail][body]acrossfade=d=${fade}:c1=qsin:c2=qsin`
    : `[0:a]aresample=48000,afade=t=out:st=${c.len - 0.08}:d=0.08`;
  const m = measure(input, shape);
  // loudness-match, but never push the loudest crackle or drip past -1 dBFS
  const gain = Math.min(c.target - m.I, -1 - m.peak);
  execFileSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...input, '-filter_complex', `${shape},volume=${gain.toFixed(2)}dB`,
    '-c:a', 'libopus', '-b:a', `${c.kbps}k`, '-vbr', 'on', '-application', 'audio', '-map_metadata', '-1', join(OUT, c.out)]);
  console.log(`${c.out}: ${(statSync(join(OUT, c.out)).size / 1024).toFixed(0)} KB, ${c.len}s, ${m.I.toFixed(1)} LUFS ${gain >= 0 ? '+' : ''}${gain.toFixed(1)} dB → ${(m.I + gain).toFixed(1)} LUFS`);
}
