/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Meter, Score } from 'musojianpu';
import type { InstrumentType, MusoJianpuDocument, MusoJianpuHeader } from './types.ts';

const INSTRUMENTS: [RegExp, InstrumentType][] = [
  [/shakuhachi|尺八/i, 'shakuhachi'], [/pipa|琵琶/i, 'pipa'], [/zheng|筝|箏/i, 'guzheng'], [/xiao|箫|簫/i, 'xiao'], [/dizi|flute|笛/i, 'dizi'], [/guqin|古琴/i, 'guqin']
];

const meterText = (meter: Meter | 'free' | undefined) =>
  meter === 'free' ? 'free' : meter ? `${meter.numerator}/${meter.denominator}` : '4/4';

function header(score: Score): MusoJianpuHeader {
  const { title, subtitles, composers, arranger, key, meter, tempo, settings } = score.header;
  const instrument = INSTRUMENTS.find(([re]) => re.test(settings.instrument ?? ''))?.[1] ?? 'erhu';
  const [n, d] = tempo?.beat ?? [1, 4];
  return {
    title: title || 'Untitled Jianpu Score',
    subtitle: subtitles.join(' · ') || undefined,
    composer: composers.join(' · ') || undefined,
    arranger,
    instrument,
    key,
    strings: settings.strings,
    fluteKey: settings.flute,
    school: instrument !== 'shakuhachi' ? undefined : /tozan|都山/i.test(settings.school ?? '') ? 'tozan' : 'kinko',
    fingering: settings.fingering,
    rhythmMode: meter === 'free' ? 'free' : 'metrical',
    time: meterText(meter),
    // In quarter notes.
    tempo: tempo?.bpm ? Math.round((tempo.bpm * n * 4) / d) : 80,
    expression: tempo?.text
  };
}

/** Sums up a score parsed by the `musojianpu` package for the controls of the workbench. */
export function toDocument(score: Score): MusoJianpuDocument {
  const lines = score.blocks.flatMap(b => (b.kind === 'music' ? [b] : []));
  // In the order they are drawn.
  const voices = score.voices.filter(v => lines.some(l => l.voice === v.id));
  const counts = voices.map(({ id }) => {
    const bars = lines.filter(l => l.voice === id).flatMap(l => l.measures).map(m => m.items.filter(i => i.kind !== 'change'));
    return { bars: bars.filter(b => b.length).length, notes: bars.flat().filter(i => i.kind === 'note' && i.pitches.length).length };
  });
  return {
    header: header(score),
    totalMeasures: Math.max(0, ...counts.map(c => c.bars)),
    totalNotes: counts.reduce((sum, c) => sum + c.notes, 0),
    score,
    voices: voices.length > 1 ? voices : undefined
  };
}
