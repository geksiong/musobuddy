import { PROGRESSION_PRESETS, createProgression, parseNote, setBeat } from 'musogrooves';
import { parseChordDetails } from 'musochords';
import { describe, expect, it } from 'vitest';
import { POPULAR_STANDARDS } from '../src/components/Accompaniment/songLibrary.ts';
import { transposeChords, transposeSong } from '../src/components/Accompaniment/transposeSong.ts';

const songs = [
  ...POPULAR_STANDARDS.map(s => ({ title: s.title, key: s.key.split(' ')[0], chords: s.chordsPerBeat })),
  ...PROGRESSION_PRESETS.map(p => ({ title: p.name, key: 'C', chords: p.chordsPerBeat })),
  { title: 'Unusual names', key: 'C', chords: ['Bb/D', '', '-', 'F#m7b5', 'Ebmaj7/G', 'C6/9', 'Cb', 'B#7', 'Gb/Bb'] },
];

/** Moves chords, and gives the new key and chords as text. */
function move(chords: string, key: string, semitones: number, toKey?: string): string {
  const moved = transposeSong(createProgression(chords.split(' ')), key, semitones, toKey);
  return `${moved.key}: ${moved.progression.map(beat => beat.name).join(' ')}`;
}

const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** The pitches of a chord's root and bass, and its intervals. Null if it is not a chord. */
function sound(chord: string, semitones = 0) {
  const details = parseChordDetails(chord);
  if (!details) return null;
  const bass = parseNote(chord.match(/\/([A-G][#b]*)$/)?.[1] ?? '');
  return {
    root: mod12(details.rootPitchClass + semitones),
    bass: bass && mod12(bass.pitchClass + semitones),
    intervals: details.intervals,
  };
}

describe('every song, up and down by up to 14 semitones', () => {
  it.each(songs)('$title', ({ key, chords }) => {
    const song = createProgression(chords);
    for (const direction of [1, -1]) {
      let stepped = { progression: song, key };
      for (let n = 1; n <= 14; n++) {
        const semitones = n * direction;
        const moved = transposeSong(song, key, semitones);
        const names = moved.progression.map(beat => beat.name);

        // The right notes
        expect(names.map(name => sound(name))).toEqual(chords.map(name => sound(name, semitones)));
        expect(parseNote(moved.key)?.pitchClass).toBe(mod12(parseNote(key)!.pitchClass + semitones));

        // One step at a time gives the same as all at once
        stepped = transposeSong(stepped.progression, stepped.key, direction);
        expect([stepped.key, ...stepped.progression.map(beat => beat.name)]).toEqual([moved.key, ...names]);

        // And back
        const back = transposeSong(moved.progression, moved.key, -semitones);
        expect([back.key, ...back.progression.map(beat => beat.name)]).toEqual([key, ...chords]);
      }
    }
  });
});

describe('spelling', () => {
  it('suits a major key', () => {
    expect(move('C G Am F', 'C', 1)).toBe('Db: Db Ab Bbm Gb');
    expect(move('C G Am F', 'C', 3)).toBe('Eb: Eb Bb Cm Ab');
    expect(move('C G Am F', 'C', -3)).toBe('A: A E F#m D');
  });

  it('suits a minor key', () => {
    expect(move('Am F C E7/G#', 'A', 4)).toBe('C#: C#m A E G#7/C');
    expect(move('Am F C E7/G#', 'A', 3)).toBe('C: Cm Ab Eb G7/B');
  });

  it('follows the key that is asked for', () => {
    expect(move('C G Am F', 'C', 6, 'F#')).toBe('F#: F# C# D#m B');
    expect(move('C G Am F', 'C', 6, 'Gb')).toBe('Gb: Gb Db Ebm B');
    expect(move('F# C# D#m B', 'F#', 0, 'Gb')).toBe('Gb: Gb Db Ebm B');
  });
});

it('leaves rests, empty beats and other text alone', () => {
  const moved = transposeSong(createProgression(['N.C.', '', '-', '%']), 'C', 5);
  expect(moved.progression.map(beat => beat.name)).toEqual(['N.C.', '', '-', '%']);
});

it('moves a chord that was changed after transposing from its new name', () => {
  const inD = transposeSong(createProgression(['C', 'Bb', '']), 'C', 2);
  const edited = setBeat(inD.progression, 1, 'G#m');
  const back = transposeSong(edited, inD.key, -2);
  expect(back.progression.map(beat => beat.name)).toEqual(['C', 'F#m', '']);
});

it('reads the key of a song from the library or a score', () => {
  const inKey = (key: string) => {
    const moved = transposeChords(['Ebm', 'Gb', 'Abm'], key, 2);
    return `${moved.key}: ${moved.progression.map(beat => beat.name).join(' ')}`;
  };
  expect(inKey('Eb Minor')).toBe('F: Fm Ab Bbm');
  expect(inKey('Ebm')).toBe('F: Fm Ab Bbm');
  expect(inKey('E♭ minor')).toBe('F: Fm Ab Bbm');
  expect(inKey('Edor')).toMatch(/^F#: /);
  expect(inKey('')).toBe('D: Fm Ab Bbm');
  expect(inKey('none')).toBe('D: Fm Ab Bbm');
});
