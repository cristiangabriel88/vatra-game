// Every encounter, location and conversation walked a few choices deep: no exceptions, no stuck screens.
import { expect, it } from 'vitest';
import { explore } from '../tools/explore';

it('no flow throws, gets stuck or opens a missing scene', () => {
  const { problems } = explore();
  const lines = [...new Map(problems.map((p) => [p.what, `${p.what} (from ${p.root}${p.path.length ? `: ${p.path.join(' / ')}` : ''})`])).values()];
  expect(lines).toEqual([]);
}, 300_000);
