/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { parse } from 'musojianpu';
import { toDocument } from './document.ts';
import type { MusoJianpuDocument } from './types.ts';

export function parseMusoJianpuScore(text: string): MusoJianpuDocument {
  const safeText = typeof text === 'string' ? text : '';
  return toDocument(parse(safeText), safeText);
}

/** Heuristically detects whether an arbitrary text file is a jianpu score. */
export function detectMusoJianpuFormat(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  // ABC shares the header fields, so judge by the music: digits (or x, for 减字) between barlines and no letter pitches.
  const music = text.split('\n')
    .filter(line => line.includes('|') && !/^\s*(?:[A-Za-z]:(?!\|)|[%@#\\]|\/\/)/.test(line))
    .map(line => line.replace(/"[^"]*"|![^!]*!|\[[A-Za-z]:[^\]]*\]/g, ''));
  if (/^\s*[KMQTI]:/m.test(text) && music.length > 0) {
    return music.every(line => /[0-7x]/.test(line) && !/[A-Gac-gz]/.test(line));
  }
  // Without a header, it takes at least two lines of digits between barlines.
  return text.split('\n').filter(line =>
    line.includes('|') && /[1-7][',/.-]*\s+[0-7-]/.test(line) && !/^\s*[A-Z]:/.test(line)
  ).length >= 2;
}
