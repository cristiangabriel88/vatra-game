import type { Ailment } from '../engine/types';

export const AILMENTS: Ailment[] = [
  { id: 'cut', name: 'Deep cut', kind: 'injury', desc: 'It opens again whenever you forget it.', drain: { health: -0.25 }, days: 5, treat: ['bandage'], worsen: 'infection', worsenDays: 3 },
  { id: 'bite', name: 'Bite wound', kind: 'injury', desc: 'Four punctures, already hot around the edges.', drain: { health: -0.3 }, days: 6, treat: ['bandage', 'antiseptic'], worsen: 'infection', worsenDays: 2 },
  { id: 'burn', name: 'Burn', kind: 'injury', desc: 'Tight, shining skin. Every breath of cold air finds it.', drain: { mind: -0.2 }, days: 5, treat: ['salve', 'bandage'] },
  { id: 'sprain', name: 'Sprained ankle', kind: 'injury', desc: 'It takes your weight, under protest.', drain: { rest: -0.3 }, days: 4, treat: ['splint'], slow: 1.35 },
  { id: 'shoulder', name: 'Wrenched shoulder', kind: 'injury', desc: 'Lifting the arm past the chest is a negotiation.', drain: { rest: -0.2 }, days: 4, treat: ['salve', 'painkiller'] },
  { id: 'fracture', name: 'Broken wrist', kind: 'injury', desc: 'Wrong in a way you can see.', drain: { health: -0.2, mind: -0.3 }, days: 0, treat: ['splint'], slow: 1.15 },
  { id: 'concussion', name: 'Struck head', kind: 'injury', desc: 'The room arrives a moment after you turn.', drain: { mind: -0.5, rest: -0.3 }, days: 3 },
  { id: 'frostnip', name: 'Frostnip', kind: 'injury', desc: 'White fingertips that burn when they wake.', drain: { health: -0.15 }, days: 3, treat: ['salve'] },
  { id: 'infection', name: 'Infected wound', kind: 'illness', desc: 'Red lines climbing from it. A smell you pretend not to notice.', drain: { health: -0.7, rest: -0.5 }, days: 0, treat: ['antiseptic', 'antibiotic'], worsen: 'fever', worsenDays: 3 },
  { id: 'chill', name: 'Chill', kind: 'illness', desc: 'A cold that has settled in behind the breastbone.', drain: { rest: -0.4, warmth: -0.6 }, days: 3, treat: ['fever'], worsen: 'fever', worsenDays: 3 },
  { id: 'fever', name: 'Fever', kind: 'illness', desc: 'The walls breathe. Your teeth will not be still.', drain: { health: -0.5, rest: -0.8, mind: -0.5, water: -0.8 }, days: 5, treat: ['fever', 'antibiotic'] },
  { id: 'gutrot', name: 'Gut-rot', kind: 'illness', desc: 'Something you ate or drank is arguing its way out.', drain: { food: -1.2, water: -1.5, rest: -0.4 }, days: 2, treat: ['antidote', 'antibiotic'] },
  { id: 'mushroom_poison', name: 'Mushroom poisoning', kind: 'illness', desc: 'Sweat, cramps, and colours at the edge of things.', drain: { health: -1.1, mind: -1.0, water: -1.0 }, days: 2, treat: ['antidote'] },
  { id: 'lungs', name: 'Smoke cough', kind: 'illness', desc: 'A rasp that will not clear. The chimney did this.', drain: { rest: -0.4, health: -0.1 }, days: 4, treat: ['antibiotic'] },
  { id: 'marked', name: 'Marked', kind: 'illness', desc: 'You answered a voice you should not have. Something knows the shape of your name now.', drain: { mind: -0.35 }, days: 0, treat: ['blacksalt'] },
];

export const AILMENT: Record<string, Ailment> = Object.fromEntries(AILMENTS.map((a) => [a.id, a]));
