/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

const SECTIONS: { title: string; rows: [code: string, meaning: string][] }[] = [
  {
    title: 'Notes & Rhythm',
    rows: [
      ["1–7  0  1'  1,", 'notes, rest, octave up / down'],
      ['5/  5//  5.  5 -', '8th, 16th, dotted, held one beat longer'],
      ['5/6/ 5/6/', 'notes written together are beamed'],
      ['#4  b7  =4', 'accidentals'],
      ['[135]/', 'chord'],
      ['{56}1', 'grace notes'],
      ['(5 6)  5~ 5  (3:5/6/5/', 'slur, tie, triplet']
    ]
  },
  {
    title: 'Markings (before the note)',
    rows: [
      ['v3  u3', 'pull bow 拉弓, push bow 推弓'],
      ['!out,1,vib!3', 'any markings, separated by commas'],
      ['!tan!  !lun!  !cuo!  !tu!', 'pipa, guzheng and dizi techniques'],
      ['T3  H3', 'trill, fermata'],
      ['!<(!1 2 !<)!3', 'crescendo; > for diminuendo'],
      ['"text"  "_text"', 'text above / below']
    ]
  },
  {
    title: 'Structure & Header',
    rows: [
      ['|:  :|  ::  |]', 'repeats and final bar'],
      ['[1.  [2.', 'endings'],
      ['!segno!  !coda!  !fine!', 'navigation; also !D.C.!, !D.S.!'],
      ['T: C: K:G M:4/4 Q:84', 'title, composer, key, meter (M:none for free rhythm), tempo'],
      ['I:instrument erhu', 'instrument; also strings, flute, fingering'],
      ['P:  w:  N:', 'section, lyrics, remark'],
      ['q: 散勾一 名九勾六,绰,吟', 'guqin 减字 under the notes; write x for a note to take its pitch from them'],
      ['q: ロ 甲ツメ,ユリ レ', 'shakuhachi fingerings and techniques, with I:instrument shakuhachi; 甲 holds until the next 乙'],
      ['I:school tozan  I:flute 1.8尺 (D)', 'shakuhachi school (kinko or tozan) and length'],
      ['q: 撮名十六｜三', '撮 with string 6 stopped and string 3 open; ｜ is full-width'],
      ['%', 'comment']
    ]
  }
];

/** Quick reference for the ABC-like notation. */
export function JianpuGuide() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 leading-relaxed">
      {SECTIONS.map(section => (
        <div key={section.title} className="space-y-1">
          <div className="font-semibold text-neutral-900 dark:text-neutral-100">{section.title}</div>
          {section.rows.map(([code, meaning]) => (
            <div key={code}>
              <code className="font-mono text-[#E05A2B] whitespace-pre-wrap">{code}</code> · {meaning}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
