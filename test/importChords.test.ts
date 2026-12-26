import { describe, expect, it } from 'vitest';
import { cleanChordSymbol, parseChordsFromAbc } from '../src/lib/abcChordParser.ts';
import { parseChordsFromChordSheet } from '../src/lib/chordSheetParser.ts';

const named = (chords: string[]) => chords.filter(Boolean).join(' ');

describe('importing chords', () => {
  it('keeps F from a chord sheet', () => {
    const chords = (sheet: string) => named(parseChordsFromChordSheet(sheet, 'smart').chordsPerBeat);
    expect(chords('[C]one [Bb]two [F]three')).toBe('C Bb F');
    expect(chords('C    G    Am    F')).toBe('C G Am F');
    expect(chords('| F | Fm | F7 | F/A |')).toBe('F Fm F7 F/A');
  });

  it('keeps F from an ABC tune', () => {
    const [tune] = parseChordsFromAbc('X:1\nT:Test\nM:4/4\nL:1/4\nK:C\n| "C"C2 E2 | "F"F2 A2 | "G7"G2 B2 |');
    expect(named(tune.chordsPerBeat)).toBe('C F G7');
  });

  it('does not take loudness and other markings for chords', () => {
    for (const marking of ['f', 'p', 'mf', 'ff', 'rit.', 'Fine', 'D.C.', 'D.S.', 'Coda']) {
      expect(cleanChordSymbol(marking), marking).toBeNull();
    }
  });
});
