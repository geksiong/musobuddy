/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Extension, Jianzi, Meter, Note, Score, Shakuhachi } from 'musojianpu';
import type {
  BeatGroup, BowingType, DynamicType, ErhuMarkings, GraceNote, GuqinJianzi, GuqinLeftFinger, InstrumentType, MusicLineNode, MusoJianpuDocument,
  MusoJianpuHeader, MusoJianpuLine, MusoJianpuNote, OrnamentType, PluckTechniqueType, ShakuhachiBendType, ShakuhachiNoteData,
  ShakuhachiTechnique, StringType
} from './types.ts';

const INSTRUMENTS: [RegExp, InstrumentType][] = [
  [/shakuhachi|尺八/i, 'shakuhachi'], [/pipa|琵琶/i, 'pipa'], [/zheng|筝|箏/i, 'guzheng'], [/xiao|箫|簫/i, 'xiao'], [/dizi|flute|笛/i, 'dizi'], [/guqin|古琴/i, 'guqin']
];
const POSITIONS: Record<string, string> = {
  pos1: '一把', pos2: '二把', pos3: '三把', pos4: '四把', pos5: '五把', upper: '上把', middle: '中把', lower: '下把', shift: '换把'
};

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
    // Playback counts in quarter notes.
    tempo: tempo?.bpm ? Math.round((tempo.bpm * n * 4) / d) : 80,
    expression: tempo?.text
  };
}

function markings(event: Note | Extension): ErhuMarkings {
  const m: ErhuMarkings = { ornaments: [] };
  for (const { name, category } of event.decorations) {
    if (category === 'bowing') m.bowing = name as BowingType;
    else if (category === 'finger') m.finger = name as ErhuMarkings['finger'];
    else if (category === 'string') m.string = name as StringType;
    else if (category === 'dynamic') m.dynamic = name as DynamicType;
    else if (category === 'ornament') m.ornaments.push(name as OrnamentType);
    else if (category === 'technique') (m.techniques ??= []).push(name as PluckTechniqueType);
    else if (name === 'shiftup') m.ornaments.push('shiftUp');
    else if (name === 'shiftdown') m.ornaments.push('shiftDown');
    else m.position = POSITIONS[name] ?? name;
  }
  if (event.annotations.length) m.customText = event.annotations.map(a => a.text).join(' ');
  return m;
}

const graces = (group: Note['graceBefore']): GraceNote[] =>
  (group?.notes ?? []).map(n => ({
    degree: n.degree, octave: n.octave, accidental: single(n.accidental ?? n.carried), underlines: n.underlines, slashed: group!.slashed || undefined
  }));

const FINGERS: Record<NonNullable<Jianzi['finger']>, GuqinLeftFinger> = {
  thumb: 'da', index: 'shi', middle: 'zhong', ring: 'ming', kneeling: 'gui'
};

/** 减字 leave out what stays the same; playback wants it spelled out to choose the right sound. */
function jianziReader(): (j: Jianzi) => GuqinJianzi {
  let stopped: string | undefined;
  let harmonic: string | undefined;
  let inHarmonics = false;
  return j => {
    if (j.actions.some(a => a.name === 'fanqi')) inHarmonics = true;
    const soundType = j.sound === 'open' ? 'san' : j.sound === 'harmonic' || inHarmonics ? 'fan' : 'an';
    const hui = j.hui ?? (soundType === 'fan' ? harmonic : stopped);
    if (soundType === 'fan') harmonic = hui;
    else if (soundType === 'an') stopped = hui;
    const targetHui = j.actions.filter(a => a.hui).at(-1)?.hui;
    if (targetHui) stopped = targetHui;
    if (j.actions.some(a => a.name === 'fanzhi')) inHarmonics = false;
    return {
      soundType, targetHui,
      hui: soundType === 'san' ? undefined : hui,
      leftFinger: j.finger ? FINGERS[j.finger] : undefined,
      rightStroke: j.stroke,
      stringNum: j.strings[0],
      secondStringNum: j.strings[1],
      actions: j.actions.map(a => a.name)
    };
  };
}

const BENDS: Partial<Record<Shakuhachi['techniques'][number], ShakuhachiBendType>> = {
  nayashi: 'nayashi', suriage: 'suri-up', surisage: 'suri-down', merikomi: 'merikomi', sori: 'sori', otoshi: 'otoshi'
};

/** What playback needs besides the pitch, which the parser has worked out already. */
function blown(s: Shakuhachi | undefined, breath: boolean): ShakuhachiNoteData {
  const techniques = (s?.techniques ?? []).filter(t => !BENDS[t]) as ShakuhachiTechnique[];
  return {
    bends: s?.techniques.flatMap(t => BENDS[t] ?? []) ?? [],
    techniques: breath ? [...techniques, 'breath'] : techniques
  };
}

/** The synth knows single accidentals only. A sign also counts for the same digit later in the bar (`carried`). */
const single = (a: string | undefined) => (a ? a[0] : null) as '#' | 'b' | '=' | null;

/** Sounds for voices named after an instrument. The yangqin is struck, so the guzheng comes closest. */
const VOICE_SOUNDS: [RegExp, InstrumentType][] = [...INSTRUMENTS, [/yangqin|扬琴|揚琴/i, 'guzheng'], [/erhu|gaohu|zhonghu|banhu|jinghu|胡/i, 'erhu']];

/**
 * Presents a score parsed by the `musojianpu` package in the shape playback and the workbench controls expect.
 * The lines are those of the first voice; if there are more, `voices` has them all.
 */
export function toDocument(score: Score, text: string): MusoJianpuDocument {
  const ids = [...new Set(score.blocks.flatMap(b => (b.kind === 'music' ? [b.voice] : [])))];
  // In the order they are drawn.
  const voices = score.voices.filter(v => ids.includes(v.id)).map(v => {
    const doc = { ...voiceDocument(score, text, v.id), voiceName: v.name };
    const instrument = VOICE_SOUNDS.find(([re]) => re.test(v.name ?? ''))?.[1];
    return instrument ? { ...doc, header: { ...doc.header, instrument } } : doc;
  });
  if (voices.length < 2) return voiceDocument(score, text, ids[0]);
  return {
    ...voiceDocument(score, text, ids[0]),
    totalMeasures: Math.max(...voices.map(v => v.totalMeasures)),
    totalNotes: voices.reduce((sum, v) => sum + v.totalNotes, 0),
    voices
  };
}

function voiceDocument(score: Score, text: string, voice: string | undefined): MusoJianpuDocument {
  const lineStarts = [0];
  for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) lineStarts.push(i + 1);
  const lineAt = (offset: number) => lineStarts.filter(s => s <= offset).length;

  const readJianzi = jianziReader();
  const { instrument } = header(score);
  const lines: MusoJianpuLine[] = [];
  const notes: MusoJianpuNote[] = [];
  let key = score.header.key;
  let totalMeasures = 0;

  score.blocks.forEach((block, b) => {
    const lineNumber = lineAt(block.source.start);
    if (block.kind !== 'music') {
      lines.push({ kind: block.kind, id: `t-${b}`, lineNumber, text: block.text });
      return;
    }
    if (block.voice !== voice) return;
    const line: MusicLineNode = { kind: 'music', id: `ml-${b}`, lineNumber, measures: [] };
    for (const m of block.measures) {
      const groups: BeatGroup[] = [];
      let beam: number | undefined;
      for (const item of m.items) {
        if (item.kind === 'change') {
          if (item.key) key = item.key;
          continue;
        }
        const top = item.kind === 'note' ? item.pitches[0] : undefined;
        const note: MusoJianpuNote = {
          kind: 'note',
          id: item.id,
          degree: item.kind === 'extension' ? -1 : top?.degree ?? 0,
          octave: top?.octave ?? 0,
          accidental: single(top?.accidental ?? top?.carried),
          chordPitches: item.kind === 'note' && item.pitches.length > 1
            ? item.pitches.map(p => ({ degree: p.degree, octave: p.octave, accidental: single(p.accidental ?? p.carried) })) : undefined,
          underlines: item.kind === 'note' ? item.underlines : 0,
          dots: item.kind === 'note' ? item.dots : 0,
          tiedToNext: (item.kind === 'note' && item.tie) || undefined,
          graceNotes: item.kind === 'note' ? graces(item.graceBefore) : [],
          postGraceNotes: item.kind === 'note' && item.graceAfter ? graces(item.graceAfter) : undefined,
          markings: markings(item),
          lyric: item.kind === 'note' ? item.lyrics[0]?.text : undefined,
          beats: item.duration[0] / item.duration[1],
          key,
          startOffset: item.source.start,
          endOffset: item.source.end,
          lineNumber
        };
        const breath = instrument === 'shakuhachi' && item.kind === 'note' && item.decorations.some(d => d.name === 'breath');
        if (item.kind === 'note' && (item.shakuhachi || breath)) note.markings.shakuhachi = blown(item.shakuhachi, breath);
        if (item.kind === 'note' && item.jianzi) note.markings.jianzi = readJianzi(item.jianzi);
        // Playback joins neighbours, so a tie on a held note belongs on its last dash.
        const previous = notes[notes.length - 1];
        if (item.kind === 'extension' && previous?.tiedToNext) {
          note.tiedToNext = true;
          previous.tiedToNext = undefined;
        }
        notes.push(note);
        const itemBeam = item.kind === 'note' ? item.beam : undefined;
        if (itemBeam !== undefined && itemBeam === beam) groups[groups.length - 1].notes.push(note);
        else groups.push({ kind: 'group', id: `g-${note.id}`, notes: [note] });
        beam = itemBeam;
      }
      if (!groups.length) continue;
      totalMeasures++;
      line.measures.push({
        id: `m-${b}-${line.measures.length}`,
        measureNumber: m.number,
        startBarline: m.startBarline,
        endBarline: m.endBarline,
        volta: m.volta && `${m.volta}.`,
        startMarkers: m.startMarks.length ? m.startMarks : undefined,
        endMarkers: m.endMarks.length ? m.endMarks : undefined,
        groups,
        startOffset: m.source.start,
        endOffset: m.source.end,
        lineNumber
      });
    }
    if (line.measures.length) lines.push(line);
  });

  const position = new Map(notes.map((n, i) => [n.id, i]));
  score.hairpins.forEach((h, i) => {
    const from = position.get(h.start);
    const to = position.get(h.end);
    if (from === undefined || to === undefined) return;
    for (const note of notes.slice(from, to + 1)) {
      note.hairpinId = i + 1;
      note.hairpinType = h.type === 'crescendo' ? 'cresc' : 'dim';
    }
  });

  return { header: header(score), lines, totalMeasures, totalNotes: notes.filter(n => n.degree > 0).length, score };
}
