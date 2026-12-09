// Sound: recorded fire, rain, floorboards and footsteps (src/audio/sounds, made by tools/sounds.ts), with synthesized wind,
// a low drone, a sparse music box and one-shot events. Until a recording has loaded, or if the browser cannot
// decode it, its synthesized stand-in plays instead.
import { on } from '../engine/bus';
import { SOUND_IDS, type Settings, type SoundId } from '../engine/save';
import { phaseOf } from '../engine/state';
import type { GameState } from '../engine/types';
import creakUrl from './sounds/creak.ogg?url';
import fireUrl from './sounds/fire.ogg?url';
import rainForestUrl from './sounds/rain-forest.ogg?url';
import rainRoofUrl from './sounds/rain-roof.ogg?url';
import walkUrl from './sounds/steps-forest.ogg?url';

let ac: AudioContext | null = null;
let master: GainNode, amb: GainNode, mus: GainNode, sfx: GainNode;
let noise: AudioBuffer;
const bed: Record<string, { g: GainNode; f: BiquadFilterNode }> = {};
let drone: { g: GainNode; o: OscillatorNode[] } | null = null;
let timer = 0;
let mood = { fire: 0, comfort: 0, tension: 0, inside: true, thunder: false, still: false };
let nextNote = 0, nextCrackle = 0, nextThunder = 0, nextCreak = 0;

// ---- recordings
type LoopId = Exclude<SoundId, 'creak' | 'walk'>;
const LOOPS: LoopId[] = ['fire', 'rainForest', 'rainRoof'];
const URL_OF: Record<SoundId, string> = { fire: fireUrl, rainForest: rainForestUrl, rainRoof: rainRoofUrl, creak: creakUrl, walk: walkUrl };
/** Evens out the recordings' own loudness, so equal sliders sound balanced. */
const TRIM: Record<LoopId, number> = { fire: 1, rainForest: 0.85, rainRoof: 0.3 };
const buf: Partial<Record<SoundId, AudioBuffer>> = {};
const userVol = {} as Record<SoundId, GainNode>; // the per-sound sliders
const level = {} as Record<LoopId, GainNode>; // how much of each loop the moment calls for
let walls: BiquadFilterNode; // forest rain heard from inside, through the walls
let last: GameState | null = null;

async function loadSamples(): Promise<void> {
  await Promise.all(SOUND_IDS.map(async (id) => {
    try {
      const data = await (await fetch(URL_OF[id])).arrayBuffer();
      buf[id] = await ac!.decodeAudioData(data);
    } catch { return; } // cannot decode here: the synthesized version stays
    if ((LOOPS as SoundId[]).includes(id)) {
      const src = ac!.createBufferSource(); src.buffer = buf[id]!; src.loop = true;
      src.connect(level[id as LoopId]); src.start(0, Math.random() * buf[id]!.duration);
    }
    if (last) audioUpdate(last);
  }));
}

function creak(k: number): void {
  const src = ac!.createBufferSource(); src.buffer = buf.creak!; src.playbackRate.value = 0.8 + Math.random() * 0.32;
  const g = ac!.createGain(); g.gain.value = k * (0.65 + Math.random() * 0.35);
  const p = ac!.createStereoPanner(); p.pan.value = Math.random() * 1.2 - 0.6;
  src.connect(g).connect(p).connect(userVol.creak); src.start(T() + Math.random() * 0.2);
}

/** Your own steps through leaf litter: a few seconds of the recording from a random point, easing in and out.
 *  A new stretch cuts the one before short, so quick walking never sounds like two people. */
let walking: { src: AudioBufferSourceNode; g: GainNode } | null = null;
function walkSteps(k: number): void {
  const b = buf.walk!, dur = 6.5, t = T();
  if (walking) { walking.g.gain.cancelScheduledValues(t); walking.g.gain.setTargetAtTime(0, t, 0.12); walking.src.stop(t + 0.6); }
  const src = ac!.createBufferSource(); src.buffer = b; src.playbackRate.value = 0.95 + Math.random() * 0.1;
  const g = ac!.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + 0.5); g.gain.setValueAtTime(k, t + dur - 1.8); g.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(g).connect(userVol.walk);
  src.start(t, Math.random() * Math.max(0, b.duration - dur * 1.1 - 0.5), dur * 1.1 + 0.1);
  walking = { src, g };
}

const T = (): number => ac!.currentTime;
const ramp = (p: AudioParam, v: number, s = 1.5): void => { p.cancelScheduledValues(T()); p.setTargetAtTime(v, T(), s / 3); };

function loopNoise(dest: AudioNode, type: BiquadFilterType, freq: number, q = 0.7): { g: GainNode; f: BiquadFilterNode } {
  const src = ac!.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 0.6 + Math.random() * 0.8;
  const f = ac!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ac!.createGain(); g.gain.value = 0;
  src.connect(f).connect(g).connect(dest); src.start();
  return { g, f };
}

export function audioOn(st: Settings): void {
  if (!ac) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.connect(ac.destination);
    amb = ac.createGain(); mus = ac.createGain(); sfx = ac.createGain();
    for (const n of [amb, mus, sfx]) n.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    const d = noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.04 * w) / 1.04; d[i] = w * 0.5 + b * 6; }
    bed.rain = loopNoise(amb, 'bandpass', 2400, 0.4);
    bed.roof = loopNoise(amb, 'lowpass', 700, 0.5);
    bed.wind = loopNoise(amb, 'bandpass', 380, 1.6);
    bed.fire = loopNoise(amb, 'lowpass', 520, 0.4);
    bed.hiss = loopNoise(amb, 'highpass', 5200, 0.3);
    const dg = ac.createGain(); dg.gain.value = 0; dg.connect(amb);
    const o = [43.65, 43.9, 65.4].map((fq) => { const x = ac!.createOscillator(); x.type = 'sine'; x.frequency.value = fq; x.connect(dg); x.start(); return x; });
    drone = { g: dg, o };
    for (const id of SOUND_IDS) { userVol[id] = ac.createGain(); userVol[id].connect(id === 'walk' ? sfx : amb); }
    walls = ac.createBiquadFilter(); walls.type = 'lowpass'; walls.frequency.value = 16000; walls.Q.value = 0.5; walls.connect(userVol.rainForest);
    for (const id of LOOPS) { level[id] = ac.createGain(); level[id].gain.value = 0; level[id].connect(id === 'rainForest' ? walls : userVol[id]); }
    void loadSamples();
    timer = window.setInterval(tick, 120);
  }
  void ac.resume();
  ramp(master.gain, 0.9, 0.6);
  amb.gain.value = st.ambience; mus.gain.value = st.music * 0.7; sfx.gain.value = st.effects;
  for (const id of SOUND_IDS) userVol[id].gain.value = st.sounds[id];
}
export function audioOff(): void { if (ac) ramp(master.gain, 0, 0.4); }

export function audioUpdate(s: GameState): void {
  if (!ac) return;
  last = s;
  const inside = s.where.at === 'cabin';
  const wx = s.weather;
  const rain = ({ drizzle: 0.12, rain: 0.3, downpour: 0.55, storm: 0.6 } as Record<string, number>)[wx] ?? 0;
  const wind = ({ wind: 0.3, gale: 0.6, storm: 0.4, blizzard: 0.7, snow: 0.1, frost: 0.05, still: 0 } as Record<string, number>)[wx] ?? 0.07;
  ramp(bed.rain.g.gain, buf.rainForest ? 0 : rain * (inside ? 0.25 : 0.8));
  ramp(bed.roof.g.gain, buf.rainRoof ? 0 : rain * (inside ? 0.9 : 0.25));
  ramp(bed.wind.g.gain, wind * (inside ? 0.45 : 1));
  ramp(bed.wind.f.frequency, inside ? 260 : 420);
  const fire = inside && s.fire.heat >= 13 ? Math.min(1, s.fire.heat / 70) * (s.fire.banked ? 0.35 : 1) : 0;
  const embers = inside && s.fire.heat > 0;
  ramp(bed.fire.g.gain, buf.fire ? 0 : fire * 0.5 + (embers ? 0.03 : 0));
  ramp(bed.hiss.g.gain, buf.fire ? 0 : fire * 0.035);
  // recordings: rain on the roof inside, the open wood outside (dripping even in mist), the hearth when home
  const wet = ({ drizzle: 0.4, rain: 0.7, downpour: 1, storm: 1 } as Record<string, number>)[wx] ?? 0;
  const drip = ({ mist: 0.15, fog: 0.12 } as Record<string, number>)[wx] ?? 0;
  ramp(level.rainRoof.gain, (inside ? wet : 0) * TRIM.rainRoof);
  ramp(level.rainForest.gain, (inside ? wet * 0.3 : Math.max(wet, drip)) * TRIM.rainForest);
  ramp(walls.frequency, inside ? 900 : 16000, 0.8);
  ramp(level.fire.gain, (fire > 0 ? 0.3 + 0.7 * fire : embers ? 0.08 : 0) * TRIM.fire);
  const tension = s.director.tension / 100, low = Math.max(0, (45 - s.stats.mind) / 45);
  ramp(drone!.g.gain, Math.min(0.5, (wx === 'still' ? 0.3 : 0) + tension * 0.22 + low * 0.2 + (s.where.at !== 'cabin' && phaseOf(s) === 'night' ? 0.1 : 0)), 3);
  drone!.o[1].frequency.setTargetAtTime(43.65 + 0.2 + low * 2.5, T(), 2);
  const ph = phaseOf(s);
  mood = { fire, comfort: inside && fire > 0.25 && s.stats.mind > 35 && tension < 0.6 ? (ph === 'evening' || ph === 'night' ? 1 : 0.5) : 0, tension, inside, thunder: wx === 'storm', still: wx === 'still' };
}

function tick(): void {
  if (!ac || ac.state !== 'running') return;
  const t = T();
  // wind gusts
  bed.wind.f.Q.value = 1.2 + Math.sin(t * 0.23) * 0.6;
  // fire crackle
  if (mood.fire > 0 && !buf.fire && t > nextCrackle) {
    nextCrackle = t + 0.05 + Math.random() * (0.9 - mood.fire * 0.6);
    click(0.05 + Math.random() * 0.14 * mood.fire, 900 + Math.random() * 3000, amb);
  }
  if (mood.thunder && t > nextThunder) { nextThunder = t + 14 + Math.random() * 40; play('thunder'); }
  // the house settling on its own
  if (mood.inside && !mood.still && t > nextCreak) { nextCreak = t + 25 + Math.random() * 80; if (Math.random() < 0.55) play(Math.random() < 0.7 ? 'creak' : 'drip', 0.45); }
  // the music box: a slow minor figure, only when things are well
  if (mood.comfort > 0 && t > nextNote) {
    const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
    const n = scale[Math.floor(Math.random() * scale.length)];
    tone(n, 2.6, 0.07 * mood.comfort, 'sine', mus, 0.004);
    if (Math.random() < 0.35) tone(n * 1.5, 2.2, 0.035 * mood.comfort, 'sine', mus, 0.004, 0.18);
    nextNote = t + 1.4 + Math.random() * 4.5;
  }
}

function tone(freq: number, dur: number, vol: number, type: OscillatorType, dest: AudioNode, attack = 0.01, delay = 0, slide = 0): void {
  const o = ac!.createOscillator(), g = ac!.createGain(), t = T() + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function click(vol: number, freq: number, dest: AudioNode, dur = 0.03, delay = 0, type: BiquadFilterType = 'bandpass'): void {
  const src = ac!.createBufferSource(); src.buffer = noise;
  const f = ac!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 1.2;
  const g = ac!.createGain(), t = T() + delay;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(dest); src.start(t, Math.random() * 3, dur + 0.1);
}

export function play(id: string, k = 1): void {
  if (!ac || ac.state !== 'running') return;
  const d = sfx;
  switch (id) {
    case 'knock3': for (let i = 0; i < 3; i++) { tone(92, 0.22, 0.6 * k, 'sine', d, 0.004, i * 0.62, -40); click(0.3 * k, 300, d, 0.06, i * 0.62, 'lowpass'); } break;
    case 'creak':
    case 'floor': // 'floor': your own weight on the boards as you move about the room
      if (buf.creak) creak(k);
      else tone(170 + Math.random() * 60, 0.7, 0.05 * k, 'sawtooth', d, 0.2, 0, 60 + Math.random() * 80);
      break;
    case 'bell': for (const [m, v] of [[1, 0.22], [2.01, 0.12], [2.76, 0.09], [5.4, 0.05]]) tone(196 * m, 5.5, v * k, 'sine', d, 0.004); break;
    case 'thunder': click(0.9 * k, 110, d, 4.5, 0, 'lowpass'); click(0.5 * k, 60, d, 6, 0.3, 'lowpass'); break;
    case 'owl': tone(392, 0.32, 0.1 * k, 'sine', d, 0.06); tone(370, 0.6, 0.1 * k, 'sine', d, 0.06, 0.5, -30); break;
    case 'wolf': tone(300, 2.8, 0.1 * k, 'triangle', d, 0.5, 0, 160); tone(450, 2.2, 0.03 * k, 'sine', d, 0.6, 0.3, 120); break;
    case 'static': click(0.22 * k, 3200, d, 2.4, 0, 'highpass'); tone(1180, 1.6, 0.012 * k, 'sine', d, 0.3, 0.4, 400); break;
    case 'voice': for (let i = 0; i < 6; i++) tone(150 + Math.random() * 90, 0.2, 0.05 * k, 'sawtooth', lowpassTo(d, 700), 0.04, i * 0.24 + Math.random() * 0.06, (Math.random() - 0.5) * 60); click(0.08 * k, 2600, d, 1.6, 0, 'highpass'); break;
    case 'musicbox': [659.25, 587.33, 523.25, 493.88, 440, 523.25, 493.88, 392].forEach((n, i) => tone(n * (i === 6 ? 0.985 : 1), 1.6, 0.11 * k, 'sine', d, 0.003, i * 0.42)); break;
    case 'whistle': tone(1100, 0.9, 0.06 * k, 'sine', d, 0.1, 0, 280); tone(1320, 1.2, 0.05 * k, 'sine', d, 0.1, 1, -400); break;
    case 'steps': for (let i = 0; i < 5; i++) click(0.22 * k, 420, d, 0.09, i * 0.52, 'lowpass'); break;
    case 'walk': // your own steps on the forest floor; a soft synthesized crunch until the recording is in
      if (buf.walk) walkSteps(k);
      else for (let i = 0; i < 8; i++) click(0.1 * k, 800 + Math.random() * 900, userVol.walk, 0.14, i * 0.8 + Math.random() * 0.08);
      break;
    case 'drip': tone(1500, 0.09, 0.07 * k, 'sine', d, 0.002, 0, 500); break;
    case 'crack': click(0.5 * k, 2200, d, 0.05); click(0.3 * k, 900, d, 0.12, 0.03); break;
    case 'birds': for (let i = 0; i < 7; i++) tone(2400 + Math.random() * 1400, 0.09, 0.03 * k, 'sine', d, 0.01, i * 0.16 + Math.random() * 0.1, 500); break;
    case 'silence': ramp(amb.gain, 0.02, 0.5); setTimeout(() => ac && ramp(amb.gain, ambVol, 6), 5000); tone(55, 5, 0.12 * k, 'sine', d, 2); break;
    case 'train': click(0.5 * k, 150, d, 6, 0, 'lowpass'); tone(311, 2.2, 0.07 * k, 'triangle', d, 0.2, 1); tone(370, 2.2, 0.06 * k, 'triangle', d, 0.2, 1); for (let i = 0; i < 10; i++) click(0.16 * k, 260, d, 0.07, 1 + i * 0.36 + (i % 2) * 0.1, 'lowpass'); break;
    case 'breath': click(0.12 * k, 800, d, 1.2, 0, 'bandpass'); click(0.1 * k, 500, d, 1.5, 1.5, 'bandpass'); break;
    case 'scratch': for (let i = 0; i < 5; i++) click(0.16 * k, 2800 + Math.random() * 1500, d, 0.2, i * 0.3 + Math.random() * 0.1); break;
    default: break;
  }
}
let ambVol = 0.7;
function lowpassTo(dest: AudioNode, freq: number): AudioNode { const f = ac!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.connect(dest); return f; }

export function initAudio(get: () => Settings): void {
  on((e) => { if (e.type === 'sound' && get().audio) play(e.id); });
  setInterval(() => { ambVol = get().ambience; }, 1000);
}
