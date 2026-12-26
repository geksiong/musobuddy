/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BeatChord, getEffectiveChord } from 'musogrooves';
import { GeneratedPosition, InstrumentName, parseChordInfo, solveFrettedProgression, VoicingOptions } from 'musochords';

/** Splits "F#m7/E" into "F#" and "m7/E" */
export function splitChordName(chord: string): [string, string] {
  const rootLength = chord[1] === '#' || chord[1] === 'b' ? 2 : 1;
  return [chord.slice(0, rootLength), chord.slice(rootLength)];
}

/** Whether two chord names mean the same chord, however they are spelled */
function isSameChord(a: string, b: string): boolean {
  const [x, y] = [a, b].map(chord => parseChordInfo(...splitChordName(chord)));
  return x.rootPitchClass === y.rootPitchClass && x.suffix === y.suffix && x.bassPitchClass === y.bassPitchClass;
}

export interface SongShapes {
  /** The chords of the song in order, without repeats of the one before */
  chords: string[];
  /** For each beat, which of the chords it has; -1 for none */
  chordOfBeat: number[];
  shapes: (GeneratedPosition | null)[];
}

/** Chooses a shape for every chord of a song, so that the changes between them are easy */
export function solveSongShapes(
  progression: BeatChord[], instrument: InstrumentName, tuning: string, options?: VoicingOptions
): SongShapes {
  const chords: string[] = [];
  const chordOfBeat = progression.map((_, beat) => {
    const chord = getEffectiveChord(progression, beat)?.chord;
    if (!chord) return -1;
    if (chord !== chords[chords.length - 1]) chords.push(chord);
    return chords.length - 1;
  });
  return { chords, chordOfBeat, shapes: solveFrettedProgression(instrument, chords, tuning, options) };
}

/** Whether a finger lies across three or more strings, as the noBarres option of musochords rules out */
export function hasWideBarre(fingers: number[]): boolean {
  return [1, 2, 3, 4].some(finger => fingers.lastIndexOf(finger) - fingers.indexOf(finger) >= 2);
}

/**
 * Finds which chord of the song is shown: the one at the beat, or else the last one like it before
 * the beat, as adding a chord moves the selection on. -1 if the song does not have it.
 */
export function findSongChord({ chords, chordOfBeat }: SongShapes, beat: number, chord: string): number {
  const here = chordOfBeat[beat] ?? chords.length - 1;
  const matches = chords.flatMap((name, i) => (isSameChord(name, chord) ? [i] : []));
  return matches.filter(i => i <= here).pop() ?? matches[0] ?? -1;
}
