/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { parseNote } from 'musogrooves';
import { measureStretch, type VoicingOptions } from 'musochords';
import { hasWideBarre } from './songShapes.ts';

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

/** Whether a database shape is within the limits that musochords applies to its own */
export function isWithinLimits(
  { frets, fingers }: { frets: number[]; fingers: number[] },
  { noBarres, maxStretch = Infinity, minFret = 1, maxFret = Infinity }: VoicingOptions
): boolean {
  return !(noBarres && hasWideBarre(fingers))
    && frets.every(f => f <= 0 || (f >= minFret && f <= maxFret))
    && measureStretch(frets, fingers) <= maxStretch;
}

/**
 * Looks up the score of a guitar shape by its frets, 0 if there is none. Where the two lowest strings
 * are at the same fret, the lowest is optional: the database has Cm as 335543, usually played x35543.
 */
export function scoreGuitarShape(frets: number[], scores: Map<string, number>): number {
  const score = scores.get(frets.join()) ?? 0;
  if (frets[0] <= 0 || frets[0] !== frets[1]) return score;
  // One point less, so that the usual shape comes first where both are listed
  return Math.max(score, (scores.get([-1, ...frets.slice(1)].join()) ?? 0) - 1);
}
