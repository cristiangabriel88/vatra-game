// One-off: records which label every `once` choice had, by its position, in the content of save version 1.
// Version 1 saves remember a picked once-choice as `o:<scene>:<index>`; the version 2 migration (src/engine/save.ts)
// uses this table to turn those into keys that survive the content being reordered.
// Run with `npx tsx tools/snapshot-once.ts` BEFORE changing content; the output is committed with the code.
import { writeFileSync } from 'node:fs';
import { HUB } from '../src/content/hub';
import { NPCS, SCENES } from '../src/content/index';
import type { Choice } from '../src/engine/types';

const out: Record<string, Record<number, string>> = {};
const take = (id: string, choices: Choice[]): void => {
  choices.forEach((c, i) => { if (c.once) (out[id] ??= {})[i] = c.label; });
};
take('hub', HUB.choices);
for (const [id, sc] of Object.entries(SCENES)) take(id, sc.choices);
for (const n of NPCS) take(`talk:${n.id}`, n.topics);

writeFileSync(new URL('../src/engine/once-v1.json', import.meta.url), JSON.stringify(out));
console.log(`once-v1.json: ${Object.keys(out).length} scenes, ${Object.values(out).reduce((a, m) => a + Object.keys(m).length, 0)} once choices`);
