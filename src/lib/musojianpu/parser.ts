/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { parse } from 'musojianpu';
import { toDocument } from './document.ts';
import { detectMusoJianpuFormat as detectLegacy, parseMusoJianpuScore as parseLegacy } from './legacyParser.ts';
import { isLegacyNotation } from './notation.ts';
import type { MusoJianpuDocument } from './types.ts';

/** Parses either notation. `score` is set on the result when the text uses the new one. */
export function parseMusoJianpuScore(text: string): MusoJianpuDocument {
  const safeText = typeof text === 'string' ? text : '';
  return isLegacyNotation(safeText) ? parseLegacy(safeText) : toDocument(parse(safeText), safeText);
}

/** Heuristically detects whether an arbitrary text file is a jianpu score in either notation. */
export function detectMusoJianpuFormat(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  if (isLegacyNotation(text)) return detectLegacy(text);
  // ABC shares the header fields, so judge by the music: digits (or x, for 减字) between barlines and no letter pitches.
  const music = text.split('\n')
    .filter(line => line.includes('|') && !/^\s*(?:[A-Za-z]:(?!\|)|[%@#\\]|\/\/)/.test(line))
    .map(line => line.replace(/"[^"]*"|![^!]*!|\[[A-Za-z]:[^\]]*\]/g, ''));
  if (/^\s*[KMQTI]:/m.test(text) && music.length > 0) {
    return music.every(line => /[0-7x]/.test(line) && !/[A-Gac-gz]/.test(line));
  }
  return detectLegacy(text);
}
