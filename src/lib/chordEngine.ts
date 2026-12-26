/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ChordEngine = 'auto' | 'chordsOverWords' | 'ultimateGuitar' | 'chordpro';
export type ActiveEngine = 'chordsOverWords' | 'ultimateGuitar' | 'chordpro';

/**
 * Auto-detects the best ChordSheetJS parser engine to use based on string content heuristics.
 */
export function detectChordEngine(content: string): { engine: ActiveEngine; reason: string } {
  if (!content || typeof content !== 'string') {
    return { engine: 'chordsOverWords', reason: 'Empty content default' };
  }

  // 1. Ultimate Guitar tags check
  const ugRegex = /\[ch\]|\[tab\]|\[Verse \d*\]|\[Chorus\]|\[Intro\]|\[Outro\]|\[Bridge\]|\[Pre-Chorus\]|\[Solo\]|\[Interlude\]/i;
  if (ugRegex.test(content)) {
    const matched = content.match(ugRegex);
    return { 
      engine: 'ultimateGuitar', 
      reason: `Detected Ultimate Guitar tag (${matched ? matched[0] : 'UG syntax'})` 
    };
  }

  // 2. ChordPro tags and bracketed chords inline with lyrics check
  const chordProDirectiveRegex = /\{title:|\{t:|\{artist:|\{subtitle:|\{st:|\{comment:|\{c:|\{key:|\{capo:|\{soc\}|\{eoc\}|\{verse\}|\{chorus\}/i;
  // Match inline bracketed chords e.g. [C], [Am7/G], [F#m]
  const inlineChordRegex = /\[[A-G][b#]?(?:maj|min|m|m7|maj7|7|sus\d?|dim|aug|add\d?|\d)*(?:\/[A-G][b#]?)?\]/i;
  
  const hasDirectives = chordProDirectiveRegex.test(content);
  const hasInlineChords = inlineChordRegex.test(content);

  if (hasDirectives || hasInlineChords) {
    const reasons: string[] = [];
    if (hasDirectives) reasons.push('ChordPro directives');
    if (hasInlineChords) reasons.push('bracketed inline chords [C]');
    return {
      engine: 'chordpro',
      reason: `Detected ChordPro syntax (${reasons.join(', ')})`
    };
  }

  // 3. Fallback to Chords Over Words
  return {
    engine: 'chordsOverWords',
    reason: 'Detected standard chords-over-words format'
  };
}
