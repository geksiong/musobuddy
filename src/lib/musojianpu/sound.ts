/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { midiFile, playback, type Score } from 'musojianpu';

/** A score that names no instrument is for the erhu here, so it should sound like one. */
export function withInstrument(score: Score): Score {
  if (score.header.settings.instrument) return score;
  return { ...score, header: { ...score.header, settings: { ...score.header.settings, instrument: 'erhu' } } };
}

/** The address of a MIDI file of the score, or null if there is nothing to play. */
export function jianpuMidiUrl(score: Score): string | null {
  try {
    if (!playback(score).notes.length) return null;
    return URL.createObjectURL(new Blob([new Uint8Array(midiFile(withInstrument(score)))], { type: 'audio/midi' }));
  } catch (err) {
    console.warn('Failed to generate MusoJianpu MIDI:', err);
    return null;
  }
}
