/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { loadAbcMidi } from '../lib/abcUtils.ts';
import { lazyPart, partsLoaded } from '../lib/lazyPart.tsx';

// Parts of the app that are not needed to show the first page. They load when they are first used,
// or once the page has settled, whichever comes first.
export const AccompanimentView = lazyPart(() => import('./Accompaniment/AccompanimentView.tsx'));
export const MetronomeView = lazyPart(() => import('./Metronome/MetronomeView.tsx'));
export const TunerView = lazyPart(() => import('./Tuner/TunerView.tsx'));
export const DroneView = lazyPart(() => import('./Drone/DroneView.tsx'));

export const ScoreAudioPlayer = lazyPart(() => import('./Score/ScoreAudioPlayer.tsx'));
export const MusoJianpuWorkbench = lazyPart(() =>
  import('./Score/MusoJianpuWorkbench.tsx').then(m => ({ default: m.MusoJianpuWorkbench }))
);
export const AbcRenderer = lazyPart(() => import('./Score/AbcRenderer.tsx').then(m => ({ default: m.AbcRenderer })));
export const Abc2svgRenderer = lazyPart(() =>
  import('./Score/Abc2svgRenderer.tsx').then(m => ({ default: m.Abc2svgRenderer }))
);
export const ChordSheetRenderer = lazyPart(() =>
  import('./Score/ChordSheetRenderer.tsx').then(m => ({ default: m.ChordSheetRenderer }))
);
export const CodeEditor = lazyPart(() => import('./Score/CodeEditor.tsx'));
export const TranscribeMelodyModal = lazyPart(() => import('./Score/TranscribeMelodyModal.tsx'));
export const ImportAbcChordsModal = lazyPart(() => import('./Accompaniment/ImportAbcChordsModal.tsx'));

/**
 * Loads the parts above, after those that the page is waiting for. The player comes first: Safari only lets it start if it is there when the
 * user clicks. The PDF, MusicXML and Guitar Pro viewers are not included, as they are very large.
 */
export async function preloadParts(): Promise<void> {
  await partsLoaded();
  await Promise.allSettled([ScoreAudioPlayer.preload()]);
  await Promise.allSettled([AccompanimentView, MetronomeView, TunerView, DroneView].map(part => part.preload()));
  await Promise.allSettled(
    [MusoJianpuWorkbench, AbcRenderer, CodeEditor, TranscribeMelodyModal, Abc2svgRenderer, ChordSheetRenderer, ImportAbcChordsModal]
      .map((part): Promise<unknown> => part.preload())
      .concat(loadAbcMidi())
  );
}
