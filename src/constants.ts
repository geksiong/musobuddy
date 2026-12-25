/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { parseChordDetails } from 'musochords';

export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Semitones above C for each note of a chord, e.g. [2, 5, 9] for Dm. Not a chord: C major.
export function getIntervalsForChord(chordName: string): number[] {
  const chord = parseChordDetails(chordName);
  if (!chord) return [0, 4, 7];
  return chord.intervals.map(v => v + chord.rootPitchClass);
}

export * from './components/Metronome/constants.ts';
export * from './components/Drone/constants.ts';
export * from './components/Tuner/constants.ts';
export * from './components/Score/constants.ts';
export * from './components/Accompaniment/constants.ts';
