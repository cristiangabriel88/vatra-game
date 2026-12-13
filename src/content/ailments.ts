import type { Ailment } from '../engine/types';

export const AILMENTS: Ailment[] = [
  { id: 'cut', name: 'Deep cut', kind: 'injury', desc: 'It opens again whenever you move carelessly.', drain: { health: -0.25 }, days: 5, treat: ['bandage', 'antiseptic'], worsen: 'infection', worsenDays: 3 },
  { id: 'bite', name: 'Bite wound', kind: 'injury', desc: 'Four punctures, already hot around the edges.', drain: { health: -0.3 }, days: 6, treat: ['bandage', 'antiseptic'], worsen: 'infection', worsenDays: 2 },
  { id: 'burn', name: 'Burn', kind: 'injury', desc: 'Tight, shining skin. Cold air stings it.', drain: { mind: -0.2 }, days: 5, treat: ['salve', 'bandage'] },
  { id: 'sprain', name: 'Sprained ankle', kind: 'injury', desc: 'Swollen. It takes your weight, but it hurts.', drain: { rest: -0.3 }, days: 4, treat: ['splint'], slow: 1.35 },
  { id: 'shoulder', name: 'Wrenched shoulder', kind: 'injury', desc: 'Lifting the arm higher than your chest hurts.', drain: { rest: -0.2 }, days: 4, treat: ['salve', 'painkiller'] },
  { id: 'fracture', name: 'Broken wrist', kind: 'injury', desc: 'Swollen, and bent at an angle it should not be.', drain: { health: -0.2, mind: -0.3 }, days: 0, treat: ['splint'], slow: 1.15 },
  { id: 'concussion', name: 'Struck head', kind: 'injury', desc: 'Your head aches, and the room swims when you turn.', drain: { mind: -0.5, rest: -0.3 }, days: 3 },
  { id: 'frostnip', name: 'Frostnip', kind: 'injury', desc: 'White fingertips that burn as they warm up.', drain: { health: -0.15 }, days: 3, treat: ['salve'] },
  { id: 'infection', name: 'Infected wound', kind: 'illness', desc: 'Red lines spreading from it, and a bad smell.', drain: { health: -0.7, rest: -0.5 }, days: 0, treat: ['antiseptic', 'antibiotic'], worsen: 'fever', worsenDays: 3 },
  { id: 'chill', name: 'Chill', kind: 'illness', desc: 'A cold in your chest. You cannot get warm.', drain: { rest: -0.4, warmth: -0.6 }, days: 3, treat: ['fever'], worsen: 'fever', worsenDays: 2, worsenCold: 40 },
  { id: 'fever', name: 'Fever', kind: 'illness', desc: 'You shiver and sweat by turns. Your teeth chatter.', drain: { health: -0.5, rest: -0.8, mind: -0.5, water: -0.8 }, days: 5, treat: ['fever', 'antibiotic'] },
  { id: 'gutrot', name: 'Gut-rot', kind: 'illness', desc: 'Cramps and a loose gut from something you ate or drank.', drain: { food: -1.2, water: -1.5, rest: -0.4 }, days: 2, treat: ['antidote', 'antibiotic'] },
  { id: 'mushroom_poison', name: 'Mushroom poisoning', kind: 'illness', desc: 'Sweat, cramps, and colours at the edge of things.', drain: { health: -1.1, mind: -1.0, water: -1.0 }, days: 2, treat: ['antidote'] },
  { id: 'lungs', name: 'Smoke cough', kind: 'illness', desc: 'A rasping cough that will not clear, from breathing smoke.', drain: { rest: -0.4, health: -0.1 }, days: 4, treat: ['antibiotic', 'cough'] },
  { id: 'marked', name: 'Marked', kind: 'illness', desc: 'You answered a voice you should not have. Something knows the shape of your name now.', drain: { mind: -0.35 }, days: 0, treat: ['blacksalt'] },
  // left by what comes to a cabin whose fire has gone out
  { id: 'frostbite', name: 'Frostbite', kind: 'injury', desc: 'Two fingers have gone white and hard. When feeling comes back, it burns.', drain: { health: -0.25, rest: -0.1 }, days: 8, treat: ['salve', 'bandage'], worsen: 'infection', worsenDays: 4, slow: 1.1 },
  { id: 'claw', name: 'Raked skin', kind: 'injury', desc: 'Four long scratches, too evenly spaced, cold to the touch.', drain: { health: -0.35 }, days: 5, treat: ['bandage', 'antiseptic'], worsen: 'infection', worsenDays: 2 },
  { id: 'hollowed', name: 'Hollowed', kind: 'illness', desc: 'Part of you is missing and you cannot say which part. Only a whole night by a living fire will bring it back.', drain: { rest: -0.1 }, days: 0 },
  { id: 'bones', name: 'Cold in the bones', kind: 'illness', desc: 'A cold that sits deep in your joints, whatever you wear.', drain: { warmth: -0.4, rest: -0.2 }, days: 2 },
];

export const AILMENT: Record<string, Ailment> = Object.fromEntries(AILMENTS.map((a) => [a.id, a]));
