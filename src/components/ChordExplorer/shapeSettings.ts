/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Places on the neck to look for shapes. Open strings are allowed in all of them.
export const NECK_POSITIONS = {
  any: { label: 'Anywhere', range: {} },
  low: { label: 'Frets 1–5', range: { minFret: 1, maxFret: 5 } },
  middle: { label: 'Frets 5–9', range: { minFret: 5, maxFret: 9 } },
  high: { label: 'Frets 7–12', range: { minFret: 7, maxFret: 12 } },
};
export type NeckPosition = keyof typeof NECK_POSITIONS;

/** How the player likes shapes to be chosen, kept between visits */
export interface ShapeSettings {
  noBarres: boolean;
  noBigStretches: boolean;
  neckPosition: NeckPosition;
  isSuggestingForSong: boolean;
}

const STORAGE_KEY = 'studio_buddy_chord_shape_settings_v1';

/** Reads the saved settings; whatever is missing or not understood is as if never set */
export function loadShapeSettings(): ShapeSettings {
  let saved: Partial<Record<keyof ShapeSettings, unknown>> | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {}
  const position = saved?.neckPosition;
  return {
    noBarres: saved?.noBarres === true,
    noBigStretches: saved?.noBigStretches === true,
    neckPosition: typeof position === 'string' && Object.hasOwn(NECK_POSITIONS, position) ? position as NeckPosition : 'any',
    isSuggestingForSong: saved?.isSuggestingForSong === true,
  };
}

export function saveShapeSettings(settings: ShapeSettings): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch {}
}
