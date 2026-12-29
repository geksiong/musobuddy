import { parse } from 'musojianpu';
import { expect, test } from 'vitest';
import { parseMusoJianpuScore } from '../src/lib/musojianpu/parser.ts';
import { MUSOJIANPU_TEMPLATES } from '../src/lib/musojianpu/samples.ts';
import { buildErhuPlaybackTimeline } from '../src/lib/musojianpu/timeline.ts';

const pitches = (text: string) => buildErhuPlaybackTimeline(parseMusoJianpuScore(text)).events.map(e => e.midi);

test.each(MUSOJIANPU_TEMPLATES.map(t => [t.id, t.content]))('the %s sample has no mistakes and can be played', (_, content) => {
  expect(parse(content).diagnostics).toEqual([]);
  expect(pitches(content).length).toBeGreaterThan(5);
});

test('a sharp lasts until the end of the bar', () => {
  expect(pitches('K:C\nM:4/4\n#4 4 =4 4 | 4 5 6 7 |')).toEqual([66, 66, 65, 65, 65, 67, 69, 71]);
});
