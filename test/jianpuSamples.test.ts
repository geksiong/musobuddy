import { parse, playback } from 'musojianpu';
import { expect, test } from 'vitest';
import { MUSOJIANPU_TEMPLATES } from '../src/lib/musojianpu/samples.ts';

test.each(MUSOJIANPU_TEMPLATES.map(t => [t.id, t.content]))('the %s sample has no mistakes and can be played', (_, content) => {
  expect(parse(content).diagnostics).toEqual([]);
  expect(playback(parse(content)).notes.length).toBeGreaterThan(5);
});
