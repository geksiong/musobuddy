/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Two text notations are in use. The original one (`@title:`, `3_{pull,一}`) is still needed for guqin and
 * shakuhachi fingerings; everything else uses the ABC-like notation of the `musojianpu` package.
 */
export function isLegacyNotation(text: string): boolean {
  if (/^\s*@[a-zA-Z_]+\s*[:：]/m.test(text)) return true;
  if (/^\s*[CIKMPQUVXZw]:/m.test(text)) return false;
  // No header to go by: look for spellings that only the original notation has.
  return text.split('\n').some(line =>
    !/^\s*(?:[A-Za-z][:：]|%|#|\/\/)/.test(line) &&
    /\{[^}]*[^\s\d#b=',/{}][^}]*\}|[0-7][',]*_|<[#b=]?[1-7][^<>()]*>|\^\/?[{#b=1-7]|\[(?:segno|coda|to coda|fine|d[cs]\b[^\]]*)\]/i
      .test(line.replace(/"[^"]*"|![^!]*!/g, ''))
  );
}
