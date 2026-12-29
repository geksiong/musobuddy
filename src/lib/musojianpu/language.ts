/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StreamLanguage, StreamParser, LanguageSupport } from '@codemirror/language';

const jianpuParser: StreamParser<unknown> = {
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

const jianpuLanguage = StreamLanguage.define(jianpuParser);

export function jianpu() {
  return new LanguageSupport(jianpuLanguage);
}
