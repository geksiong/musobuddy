/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as legacy from './legacyMacros.ts';
import * as modern from './modernMacros.ts';
import { isLegacyNotation } from './notation.ts';

export type { TextEditResult } from './legacyMacros.ts';

/** Picks the implementation that matches the notation the text is written in. */
const either = <A extends unknown[], R>(
  forLegacy: (text: string, ...args: A) => R,
  forModern: (text: string, ...args: A) => R
) => (text: string, ...args: A): R => (isLegacyNotation(text) ? forLegacy : forModern)(text, ...args);

export const macroShiftOctave = either(legacy.macroShiftOctave, modern.macroShiftOctave);
export const macroAdjustUnderlines = either(legacy.macroAdjustUnderlines, modern.macroAdjustUnderlines);
export const macroToggleDot = either(legacy.macroToggleDot, modern.macroToggleDot);
export const macroToggleAccidental = either(legacy.macroToggleAccidental, modern.macroToggleAccidental);
export const macroToggleMarking = either(legacy.macroToggleMarking, modern.macroToggleMarking);
export const macroToggleSlur = either(legacy.macroToggleSlur, modern.macroToggleSlur);
export const macroWrapChord = either(legacy.macroWrapChord, modern.macroWrapChord);
export const macroWrapTriplet = either(legacy.macroWrapTriplet, modern.macroWrapTriplet);
export const macroWrapHairpin = either(legacy.macroWrapHairpin, modern.macroWrapHairpin);
export const macroInsertSnippet = either(legacy.macroInsertSnippet, modern.macroInsertSnippet);
export const macroInsertGraceNote = either(legacy.macroInsertGraceNote, modern.macroInsertGraceNote);
export const macroSetTempo = either(legacy.macroSetTempo, modern.macroSetTempo);
export const macroSetInstrument = either(legacy.macroSetInstrument, modern.macroSetInstrument);
export const macroSetRhythmMode = either(legacy.macroSetRhythmMode, modern.macroSetRhythmMode);
export const macroSetFingering = either(legacy.macroSetFingering, modern.macroSetFingering);
export const macroSetKey = either(legacy.macroSetKey, modern.macroSetKey);
export const macroTransposeKey = either(legacy.macroTransposeKey, modern.macroTransposeKey);
export const macroShiftScaleDegrees = either(legacy.macroShiftScaleDegrees, modern.macroShiftScaleDegrees);
export const macroTidyFormatting = either(legacy.macroTidyFormatting, modern.macroTidyFormatting);

export const macroSetShakuhachiLength = either(legacy.macroSetShakuhachiLength, modern.macroSetShakuhachiLength);
export const macroSetShakuhachiSchool = either(legacy.macroSetShakuhachiSchool, modern.macroSetShakuhachiSchool);
