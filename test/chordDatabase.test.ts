import { generateChordVoicings } from 'musochords';
import { describe, expect, it } from 'vitest';
import { countFromNut, fitsTuning, scoreGuitarShape } from '../src/components/ChordExplorer/chordDatabase.ts';

const guitar = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
const shape = (frets: number[], baseFret: number, barres: number[] = []) => ({ frets, fingers: [], baseFret, barres });

describe('countFromNut', () => {
  it('moves shapes up to their base fret', () => {
    // Bm at the 7th fret, which would be Fm at the nut
    expect(countFromNut(shape([1, 3, 3, 1, 1, 1], 7, [1]))).toEqual({ frets: [7, 9, 9, 7, 7, 7], barres: [7] });
  });

  it('leaves open and muted strings alone', () => {
    expect(countFromNut(shape([-1, 0, 1, 2, 3, 0], 5)).frets).toEqual([-1, 0, 5, 6, 7, 0]);
  });

  it('leaves shapes at the nut alone', () => {
    expect(countFromNut(shape([-1, 3, 2, 0, 1, 0], 1)).frets).toEqual([-1, 3, 2, 0, 1, 0]);
  });
});

describe('fitsTuning', () => {
  it('accepts the same strings, in any octave', () => {
    expect(fitsTuning(guitar, [40, 45, 50, 55, 59, 64])).toBe(true);
    expect(fitsTuning(['G4', 'C4', 'E4', 'A4'], [55, 60, 64, 69])).toBe(true);
  });

  it('refuses other tunings and instruments', () => {
    expect(fitsTuning(guitar, [38, 45, 50, 55, 57, 62])).toBe(false); // DADGAD
    expect(fitsTuning(guitar, [28, 33, 38, 43])).toBe(false); // bass
  });
});

describe('scoreGuitarShape', () => {
  // The shapes that the database has for each chord
  it.each([
    ['C', 'minor', '335543', ['x31013', '335543', '8655xx']],
    ['B', 'minor', '224432', ['224432', '799777']],
    ['G', 'minor', '355333', ['310033', '355333', 'xx5786']],
    ['F', 'major', 'xx3211', ['133211', 'xx3211', 'xx3565']],
  ])('puts %s %s as %s first', (key, suffix, best, shapes) => {
    const scores = new Map(generateChordVoicings('guitar', key, suffix, 'standard', 500).map(v => [v.frets.join(), v.score]));
    const score = (shape: string) => scoreGuitarShape([...shape].map(f => (f === 'x' ? -1 : Number(f))), scores);
    expect(shapes.sort((a, b) => score(b) - score(a))[0]).toBe(best);
  });

  it('gives 0 to shapes without a score', () => {
    expect(scoreGuitarShape([1, 1, 1, 1, 1, 1], new Map())).toBe(0);
  });
});
