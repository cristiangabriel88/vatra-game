// Sound: recorded fire, rain, floorboards and footsteps (src/audio/sounds, made by tools/sounds.ts), with synthesized wind,
// a low drone, a sparse music box and one-shot events. Until a recording has loaded, or if the browser cannot
// decode it, its synthesized stand-in plays instead.
import { on } from '../engine/bus';
import { SOUND_IDS, type Settings, type SoundId } from '../engine/save';
import { phaseOf, seasonOf } from '../engine/state';
import type { GameState } from '../engine/types';

let ac: AudioContext | null = null;
let master: GainNode, amb: GainNode, mus: GainNode, sfx: GainNode;
let noise: AudioBuffer;
const bed: Record<string, { g: GainNode; f: BiquadFilterNode }> = {};
let drone: { g: GainNode; o: OscillatorNode[] } | null = null;
let timer = 0;
let mood = { fire: 0, comfort: 0, tension: 0, inside: true, thunder: false, still: false, dark: 0 };
let nextNote = 0, nextCrackle = 0, nextThunder = 0, nextCreak = 0, nextDread = 0;

// ---- recordings
type LoopId = 'fire' | 'rainForest' | 'rainRoof' | 'forestDay' | 'forestNight' | 'crickets';
const LOOPS: LoopId[] = ['fire', 'rainForest', 'rainRoof', 'forestDay', 'forestNight', 'crickets'];
/** Heard through the walls when you are indoors. */
const OUTDOOR: LoopId[] = ['rainForest', 'forestDay', 'forestNight', 'crickets'];
const FILES = import.meta.glob('./sounds/*.ogg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
/** The clips behind each sound; where there are several, one is picked at random (loops play together). */
const CLIPS: Record<SoundId, string[]> = {
  fire: ['fire'], rainForest: ['rain-forest'], rainRoof: ['rain-roof'],
  forestDay: ['forest-day-1', 'forest-day-2'], forestNight: ['forest-night-1', 'forest-night-2'], crickets: ['crickets'],
  creak: ['creak'], walk: ['steps-forest', 'steps-forest-2', 'steps-forest-3', 'steps-forest-4', 'steps-forest-5'],
  knock: ['knock-1', 'knock-2'], howl: ['howl-1', 'howl-2', 'howl-3'], door: ['door'],
};
const BOARDS = ['steps-wood-1', 'steps-wood-2'];
/** Evens out the recordings' own loudness, so equal sliders sound balanced. */
const TRIM: Record<LoopId, number> = { fire: 1, rainForest: 0.85, rainRoof: 0.3, forestDay: 0.8, forestNight: 0.8, crickets: 0.5 };
const buf: Record<string, AudioBuffer> = {};
const got = (id: SoundId): AudioBuffer[] => CLIPS[id].filter((n) => buf[n]).map((n) => buf[n]);
const pickBuf = (names: string[]): AudioBuffer | null => { const l = names.filter((n) => buf[n]); return l.length ? buf[l[Math.floor(Math.random() * l.length)]] : null; };
const userVol = {} as Record<SoundId, GainNode>; // the per-sound sliders
const level = {} as Record<LoopId, GainNode>; // how much of each loop the moment calls for
const muffle = {} as Record<LoopId, BiquadFilterNode>; // the outdoors heard from inside, through the walls
let last: GameState | null = null;
let quietUntil = 0; // music and the low drone hold back for the first seconds after the game starts or continues
let loaded = false; // the recordings have finished loading (or failed): only then may the synthesized stand-ins sound

async function loadSamples(): Promise<void> {
  const owner = new Map<string, SoundId>();
  for (const id of SOUND_IDS) for (const n of CLIPS[id]) owner.set(n, id);
  for (const n of BOARDS) owner.set(n, 'creak');
  await Promise.all([...owner.keys()].map(async (name) => {
    try {
      const data = await (await fetch(FILES[`./sounds/${name}.ogg`])).arrayBuffer();
      buf[name] = await ac!.decodeAudioData(data);
    } catch { return; } // cannot decode here: the synthesized version stays
    const id = owner.get(name)!;
    if ((LOOPS as SoundId[]).includes(id) && CLIPS[id].includes(name)) {
      const src = ac!.createBufferSource(); src.buffer = buf[name]; src.loop = true;
      src.connect(level[id as LoopId]); src.start(0, Math.random() * buf[name].duration);
    }
    if (last) audioUpdate(last);
  }));
  loaded = true;
  if (last) audioUpdate(last);
}

/** A one-shot recording from the sound's clips, at a random pitch and place in the stereo field. */
function shot(id: SoundId, k: number, spread = 0.06, names = CLIPS[id]): boolean {
  const b = pickBuf(names); if (!b) return false;
  const src = ac!.createBufferSource(); src.buffer = b; src.playbackRate.value = 1 - spread + Math.random() * spread * 2;
  const g = ac!.createGain(); g.gain.value = k * (0.8 + Math.random() * 0.2);
  const p = ac!.createStereoPanner(); p.pan.value = Math.random() * 1.2 - 0.6;
  src.connect(g).connect(p).connect(userVol[id]); src.start(T());
  return true;
}

function creak(k: number): void {
  const src = ac!.createBufferSource(); src.buffer = buf.creak; src.playbackRate.value = 0.8 + Math.random() * 0.32;
  const g = ac!.createGain(); g.gain.value = k * (0.65 + Math.random() * 0.35);
  const p = ac!.createStereoPanner(); p.pan.value = Math.random() * 1.2 - 0.6;
  src.connect(g).connect(p).connect(userVol.creak); src.start(T() + Math.random() * 0.2);
}

/** Your own steps: a few seconds of a recording from a random point, easing in and out.
 *  A new stretch cuts the one before short, so quick walking never sounds like two people. */
let walking: { src: AudioBufferSourceNode; g: GainNode } | null = null;
function walkSteps(k: number, names: string[], id: SoundId, dur: number): boolean {
  const b = pickBuf(names); if (!b) return false;
  dur = Math.min(dur, b.duration * 0.8);
  const t = T();
  if (walking) { walking.g.gain.cancelScheduledValues(t); walking.g.gain.setTargetAtTime(0, t, 0.12); walking.src.stop(t + 0.6); }
  const src = ac!.createBufferSource(); src.buffer = b; src.playbackRate.value = 0.95 + Math.random() * 0.1;
  const g = ac!.createGain(), fade = Math.min(1.8, dur / 3);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + Math.min(0.5, fade)); g.gain.setValueAtTime(k, t + dur - fade); g.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(g).connect(userVol[id]);
  src.start(t, Math.random() * Math.max(0, b.duration - dur * 1.1 - 0.5), dur * 1.1 + 0.1);
  walking = { src, g };
  return true;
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
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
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
    const OUT_SFX: SoundId[] = ['walk', 'knock', 'howl', 'door'];
    for (const id of SOUND_IDS) { userVol[id] = ac.createGain(); userVol[id].connect(OUT_SFX.includes(id) ? sfx : amb); }
    for (const id of OUTDOOR) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 16000; f.Q.value = 0.5; f.connect(userVol[id]); muffle[id] = f; }
    for (const id of LOOPS) { level[id] = ac.createGain(); level[id].gain.value = 0; level[id].connect(OUTDOOR.includes(id) ? muffle[id] : userVol[id]); }
    void loadSamples();
    timer = window.setInterval(tick, 120);
  }
  void ac.resume();
  quietUntil = T() + 5;
  // silence first, then a slow swell, so nothing thumps in when the game is continued
  master.gain.cancelScheduledValues(T()); master.gain.setValueAtTime(0, T()); master.gain.linearRampToValueAtTime(0.9, T() + 9);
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
  ramp(bed.rain.g.gain, !loaded || got('rainForest').length ? 0 : rain * (inside ? 0.25 : 0.8));
  ramp(bed.roof.g.gain, !loaded || got('rainRoof').length ? 0 : rain * (inside ? 0.9 : 0.25));
  ramp(bed.wind.g.gain, inside ? 0 : wind); // no wailing through the cabin walls: only what is recorded there
  ramp(bed.wind.f.frequency, inside ? 260 : 420);
  const fire = inside && s.fire.heat >= 13 ? Math.min(1, s.fire.heat / 70) * (s.fire.banked ? 0.35 : 1) : 0;
  const embers = inside && s.fire.heat > 0;
  ramp(bed.fire.g.gain, !loaded || got('fire').length ? 0 : fire * 0.5 + (embers ? 0.03 : 0));
  ramp(bed.hiss.g.gain, !loaded || got('fire').length ? 0 : fire * 0.035);
  // recordings: rain on the roof inside, the open wood outside (dripping even in mist), the hearth when home
  const wet = ({ drizzle: 0.4, rain: 0.7, downpour: 1, storm: 1 } as Record<string, number>)[wx] ?? 0;
  const drip = ({ mist: 0.15, fog: 0.12 } as Record<string, number>)[wx] ?? 0;
  ramp(level.rainRoof.gain, (inside ? wet : 0) * TRIM.rainRoof);
  ramp(level.rainForest.gain, (inside ? wet * 0.3 : Math.max(wet, drip)) * TRIM.rainForest);
  // the wood by day and by night, and crickets on autumn evenings: heard through the walls from inside, drowned by rain and wind
  const ph = phaseOf(s);
  const hush = Math.min(1, wet + (({ wind: 0.3, gale: 0.8, blizzard: 0.9, snow: 0.5, frost: 0.3 } as Record<string, number>)[wx] ?? 0));
  const calm = (inside ? 0.18 : 1) * (1 - hush);
  const dayK = ({ dawn: 0.6, morning: 1, afternoon: 1, dusk: 0.5 } as Record<string, number>)[ph] ?? 0;
  const nightK = ({ dawn: 0.4, dusk: 0.5, evening: 1, night: 1 } as Record<string, number>)[ph] ?? 0;
  const cricketK = seasonOf(s) === 'autumn' && wx !== 'frost' ? ({ dusk: 0.6, evening: 1, night: 0.8 } as Record<string, number>)[ph] ?? 0 : 0;
  ramp(level.forestDay.gain, dayK * calm * TRIM.forestDay, 4);
  ramp(level.forestNight.gain, nightK * calm * TRIM.forestNight, 4);
  ramp(level.crickets.gain, cricketK * calm * TRIM.crickets, 4);
  for (const id of OUTDOOR) ramp(muffle[id].frequency, inside ? 900 : 16000, 0.8);
  ramp(level.fire.gain, (fire > 0 ? 0.3 + 0.7 * fire : embers ? 0.08 : 0) * TRIM.fire);
  const tension = s.director.tension / 100, low = Math.max(0, (45 - s.stats.mind) / 45);
  // the cold hearth: the drone rises a little with each stage of the dark, at home, but stays a low undertone
  const dark = inside ? s.vars['dark_stage'] ?? 0 : 0;
  const droneCap = dark > 0 ? 0.22 : 0.5;
  ramp(drone!.g.gain, T() < quietUntil ? 0 : Math.min(droneCap, (wx === 'still' ? 0.3 : 0) + tension * 0.22 + low * 0.2 + dark * 0.03 + (s.where.at !== 'cabin' && phaseOf(s) === 'night' ? 0.1 : 0)), 3);
  drone!.o[1].frequency.setTargetAtTime(43.65 + 0.2 + low * 2.5, T(), 2);
  mood = { fire, comfort: inside && fire > 0.25 && s.stats.mind > 35 && tension < 0.6 ? (ph === 'evening' || ph === 'night' ? 1 : 0.5) : 0, tension, inside, thunder: wx === 'storm', still: wx === 'still', dark };
}

function tick(): void {
  if (!ac || ac.state !== 'running') return;
  const t = T();
  if (quietUntil && t >= quietUntil) { quietUntil = 0; if (last) audioUpdate(last); }
  // wind gusts
  bed.wind.f.Q.value = 1.2 + Math.sin(t * 0.23) * 0.6;
  // fire crackle
  if (mood.fire > 0 && loaded && !got('fire').length && t > nextCrackle) {
    nextCrackle = t + 0.05 + Math.random() * (0.9 - mood.fire * 0.6);
    click(0.05 + Math.random() * 0.14 * mood.fire, 900 + Math.random() * 3000, amb);
  }
  if (mood.thunder && t > nextThunder) { nextThunder = t + 14 + Math.random() * 40; play('thunder'); }
  // the house settling on its own
  if (mood.inside && !mood.still && t > nextCreak) { nextCreak = t + 25 + Math.random() * 80; if (Math.random() < 0.55) play(Math.random() < 0.7 ? 'creak' : 'drip', 0.45); }
  // a cold house is never quiet: breathing, scratching, steps and knocks, closer together at each stage
  if (mood.inside && mood.dark > 0 && t >= quietUntil) {
    if (!nextDread) nextDread = t + 20 + Math.random() * 30;
    else if (t > nextDread) {
      nextDread = t + Math.max(12, 70 - mood.dark * 14) + Math.random() * 40;
      const pool = ['breath', 'scratch', 'steps', 'floor', 'knock3', 'voice'].slice(0, 2 + mood.dark);
      play(pool[Math.floor(Math.random() * pool.length)], 0.35 + mood.dark * 0.1);
    }
  } else nextDread = 0;
  // the music box: a slow minor figure, only when things are well
  if (mood.comfort > 0 && t > nextNote && t >= quietUntil) {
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
    case 'knock3': if (shot('knock', 0.9 * k, 0.03)) break;
      for (let i = 0; i < 3; i++) { tone(92, 0.22, 0.6 * k, 'sine', d, 0.004, i * 0.62, -40); click(0.3 * k, 300, d, 0.06, i * 0.62, 'lowpass'); } break;
    case 'creak':
    case 'floor': // 'floor': your own weight on the boards as you move about the room
      if (id === 'floor' && Math.random() < 0.5 && walkSteps(k, BOARDS, 'creak', 3.5)) break;
      if (got('creak').length) creak(k);
      else tone(170 + Math.random() * 60, 0.7, 0.05 * k, 'sawtooth', d, 0.2, 0, 60 + Math.random() * 80);
      break;
    case 'bell': for (const [m, v] of [[1, 0.22], [2.01, 0.12], [2.76, 0.09], [5.4, 0.05]]) tone(196 * m, 5.5, v * k, 'sine', d, 0.004); break;
    case 'thunder': click(0.9 * k, 110, d, 4.5, 0, 'lowpass'); click(0.5 * k, 60, d, 6, 0.3, 'lowpass'); break;
    case 'owl': tone(392, 0.32, 0.1 * k, 'sine', d, 0.06); tone(370, 0.6, 0.1 * k, 'sine', d, 0.06, 0.5, -30); break;
    case 'wolf': if (shot('howl', 0.8 * k, 0.05)) break;
      tone(300, 2.8, 0.1 * k, 'triangle', d, 0.5, 0, 160); tone(450, 2.2, 0.03 * k, 'sine', d, 0.6, 0.3, 120); break;
    case 'static': click(0.22 * k, 3200, d, 2.4, 0, 'highpass'); tone(1180, 1.6, 0.012 * k, 'sine', d, 0.3, 0.4, 400); break;
    case 'voice': for (let i = 0; i < 6; i++) tone(150 + Math.random() * 90, 0.2, 0.05 * k, 'sawtooth', lowpassTo(d, 700), 0.04, i * 0.24 + Math.random() * 0.06, (Math.random() - 0.5) * 60); click(0.08 * k, 2600, d, 1.6, 0, 'highpass'); break;
    case 'musicbox': [659.25, 587.33, 523.25, 493.88, 440, 523.25, 493.88, 392].forEach((n, i) => tone(n * (i === 6 ? 0.985 : 1), 1.6, 0.11 * k, 'sine', d, 0.003, i * 0.42)); break;
    case 'whistle': tone(1100, 0.9, 0.06 * k, 'sine', d, 0.1, 0, 280); tone(1320, 1.2, 0.05 * k, 'sine', d, 0.1, 1, -400); break;
    case 'steps': for (let i = 0; i < 5; i++) click(0.22 * k, 420, d, 0.09, i * 0.52, 'lowpass'); break;
    case 'walk': // your own steps on the forest floor; a soft synthesized crunch until the recording is in
      if (walkSteps(k, CLIPS.walk, 'walk', 6.5)) break;
      for (let i = 0; i < 8; i++) click(0.1 * k, 800 + Math.random() * 900, userVol.walk, 0.14, i * 0.8 + Math.random() * 0.08);
      break;
    case 'door': if (!shot('door', k, 0.04)) click(0.3 * k, 500, d, 0.3, 0, 'lowpass'); break;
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
