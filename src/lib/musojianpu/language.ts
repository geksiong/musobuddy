/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StreamLanguage, StreamParser, LanguageSupport } from '@codemirror/language';

const musoJianpuParser: StreamParser<unknown> = {
  token(stream) {
    if (stream.sol()) {
      // Header directives: @title:, @key:, @time:, @tempo:, etc.
      if (stream.match(/^@[a-zA-Z_]+\s*:/)) {
        return 'keyword';
      }
      // Section header line
      if (stream.match(/^S:/i)) {
        stream.eatWhile(/[^]/);
        return 'heading';
      }
      // Lyrics line
      if (stream.match(/^L:/i)) {
        stream.eatWhile(/[^]/);
        return 'string';
      }
      // Text / footnote line
      if (stream.match(/^T:/i)) {
        stream.eatWhile(/[^]/);
        return 'meta';
      }
      // Comments
      if (stream.match(/^(#|\/\/).*/)) {
        return 'comment';
      }
    }

    // Erhu markings in braces {pull,二,vib}
    if (stream.match(/^\{[^}]*\}/)) {
      return 'attributeName';
    }

    // Grace notes ^5_, ^5/, ^5//, ^/5, ^{5/6/}, or ^/{5/6/}
    if (stream.match(/^\^\/?(\{[^}]*\}|[#b=]?[1-7][',]*[_/]*)/)) {
      return 'meta';
    }

    // Volta brackets ([1., [2., [1,2.]) & navigation markers ([segno], [coda], [to coda], [fine], [dc al fine], [ds al coda], [segue])
    if (stream.match(/^\[(?:\d+(?:[,\-]\d+)*\.\]?|[^\[\]]+\])/)) {
      return 'tagName';
    }

    // Barlines |, ||, |], |:, :|, :||:
    if (stream.match(/^(:?\|\|:?|\|\]|\|:|:\||\|)/)) {
      return 'punctuation';
    }

    // Slur, tuplet & crescendo/diminuendo hairpin parentheses
    if (stream.match(/^((<|>|cresc|dim)\(|\d+\(|\(|\))/i)) {
      return 'bracket';
    }

    // Angle-bracket chords (<1 3 5>/) and plus-joined chords (1+3+5/)
    if (stream.match(/^<[^<>()]+>[_/]*\.*~?/) || stream.match(/^[#b=]?[1-7][',]*(?:\+[#b=]?[1-7][',]*)+[_/]*\.*~?/)) {
      return 'number';
    }

    // Jianpu notes with accidentals, octaves, underlines (_ or /), dots
    if (stream.match(/^[#b=]?[0-7][',]*[_/]*\.*~?/)) {
      return 'number';
    }

    // Prolongation dash
    if (stream.match(/^-/)) {
      return 'operator';
    }

    stream.next();
    return null;
  }
};

export const musoJianpuLanguage = StreamLanguage.define(musoJianpuParser);

export function musoJianpu() {
  return new LanguageSupport(musoJianpuLanguage);
}

/** Highlighting for the ABC-like notation. */
const modernParser: StreamParser<unknown> = {
  token(stream) {
    if (stream.sol()) {
      if (stream.match(/^\s*P:.*/)) return 'heading';
      if (stream.match(/^\s*w:.*/)) return 'string';
      if (stream.match(/^\s*q:.*/)) return 'tagName';
      if (stream.match(/^\s*N:.*/)) return 'meta';
      if (stream.match(/^\s*[A-Za-z]:(?!\|)/)) {
        stream.skipToEnd();
        return 'keyword';
      }
    }
    if (stream.match(/^%.*/)) return 'comment';
    if (stream.match(/^![^!]*!/) || stream.match(/^"[^"]*"/)) return 'attributeName';
    if (stream.match(/^\{[^}]*\}/)) return 'meta';
    if (stream.match(/^\[[A-Za-z]:[^\]]*\]/)) return 'keyword';
    if (stream.match(/^\[\d+(?:[,-]\d+)*\.\]?/)) return 'tagName';
    if (stream.match(/^(?::\|\|:|:\|:|::|\|\]|\|\||\|:|:\||\|)/)) return 'punctuation';
    if (stream.match(/^\([2-9]:(?:\d?:){0,2}/) || stream.match(/^[()]/)) return 'bracket';
    if (stream.match(/^(?:\[[^\]]*\]|x|(?:##|bb|[#b=])?[0-7][',]*)[/.]*~?/)) return 'number';
    if (stream.match(/^-/)) return 'operator';
    if (stream.match(/^[A-Zac-wyz]/)) return 'attributeName';
    stream.next();
    return null;
  }
};

const modernLanguage = StreamLanguage.define(modernParser);

export function jianpu() {
  return new LanguageSupport(modernLanguage);
}
