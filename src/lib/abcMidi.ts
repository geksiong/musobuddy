/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as abcjs from 'abcjs';

/** The MIDI file for one tune, or null if abcjs cannot make one. */
export function renderAbcMidi(abc: string, transpose: number): Uint8Array | null {
  const div = document.createElement('div');
  const visualObjs = abcjs.renderAbc(div, abc, {
    visualTranspose: transpose
  });
  
  if (visualObjs && visualObjs.length > 0) {
    const res = abcjs.synth.getMidiFile(visualObjs[0], {
      midiOutputType: 'binary'
    }) as any;

    let rawBytes: Uint8Array | null = null;
    if (Array.isArray(res) && res.length > 0) {
      rawBytes = res[0] instanceof Uint8Array ? res[0] : new Uint8Array(res[0]);
    } else if (res instanceof Uint8Array) {
      rawBytes = res;
    }
    return rawBytes;
  }
  return null;
}
