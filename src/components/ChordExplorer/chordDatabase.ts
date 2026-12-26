/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { parseNote } from 'musogrooves';

export interface DBPosition {
  /** Counted from baseFret, which is 1 here; 0 is an open string and -1 a muted one */
  frets: number[];
  fingers: number[];
  baseFret: number;
  /** Counted from baseFret too */
  barres: number[];
  capo?: boolean;
}

/** Counts the frets and barres of a database shape from the nut */
export function countFromNut({ frets, barres = [], baseFret }: DBPosition): { frets: number[]; barres: number[] } {
  const fromNut = (fret: number) => (fret > 0 ? fret + (baseFret || 1) - 1 : fret);
  return { frets: frets.map(fromNut), barres: barres.map(fromNut) };
}

/**
 * Whether shapes for the database's tuning, given as names such as "E2", also fit strings with these
 * MIDI notes. The octave may differ, as on a ukulele with a low G.
 */
export function fitsTuning(standard: string[], midi: number[]): boolean {
  return standard.length === midi.length
    && standard.every((note, i) => parseNote(note.replace(/\d+$/, ''))?.pitchClass === midi[i] % 12);
}
