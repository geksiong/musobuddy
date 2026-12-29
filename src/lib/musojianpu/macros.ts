/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Editing commands for jianpu text. */

import {
  lookupDecoration, parse, respellShakuhachi, shakuhachiRegisters, shiftFingerings, type Jianzi, type MusicLine, type Note, type Shakuhachi
} from 'musojianpu';
import { getErhuKeyInfo, transposeKeyName } from './erhuKeys.ts';
import { getShakuhachiLengthInfo } from './shakuhachi.ts';
import type { InstrumentType, ShakuhachiRegister, ShakuhachiSchool } from './types.ts';

export interface TextEditResult {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

/** A note in the text. `prefix` is where the markings, grace notes and brackets in front of it begin. */
interface NoteSpan {
  prefix: number;
  start: number;
  end: number;
}

const PREFIX_PIECE = /(?:![^!\n]*!|"[^"\n]*"|\{[^}\n]*\}|\((?:[2-9]:(?:\d?:){0,2})?|[A-Zac-wyz])$/;
const PIECES = /![^!\n]*!|"[^"\n]*"|\{[^}\n]*\}|\((?:[2-9]:(?:\d?:){0,2})?|[A-Zac-wyz]/g;
const CORE = /^(\[[^\]]*\]|x|(?:##|bb|[#b=])?[0-7][',]*)([/.]*)(~?)$/;
const PITCH = /(##|bb|[#b=])?([1-7])([',]*)/g;
/** Everything on a music line that may contain digits which are not notes. */
const NOT_NOTES = `![^!]*!|"[^"]*"|\\[[A-Za-z]:[^\\]]*\\]|\\[\\d+(?:[,-]\\d+)*\\.\\]?|\\([2-9]:(?:\\d?:){0,2}|%.*$`;

const isMusic = (line: string) => Boolean(line.trim()) && !/^\s*(?:[A-Za-z]:(?!\|)|%)/.test(line);

function noteSpans(text: string): NoteSpan[] {
  return parse(text).blocks.flatMap(block => (block.kind === 'music' ? block.measures : []).flatMap(m =>
    m.items.filter(item => item.kind === 'note').map(({ source: { start, end } }) => {
      let prefix = start;
      const lineStart = text.lastIndexOf('\n', start - 1) + 1;
      for (let m; (m = text.slice(lineStart, prefix).match(PREFIX_PIECE)); ) prefix -= m[0].length;
      return { prefix, start, end };
    })
  ));
}

function targets(text: string, from: number, to: number): NoteSpan[] {
  const spans = noteSpans(text);
  if (from !== to) return spans.filter(s => s.start < to && s.end > from);
  const on = spans.filter(s => s.prefix <= from && from <= s.end);
  const before = spans.filter(s => s.end < from && from - s.end <= 1 && text[s.end] !== '\n');
  return (on.length ? on : before).slice(-1);
}

const splice = (text: string, start: number, end: number, insert: string) => text.slice(0, start) + insert + text.slice(end);

/** Rewrites the targeted notes, last to first so that earlier offsets stay valid. */
function editNotes(
  text: string, from: number, to: number, edit: (prefix: string, core: string) => [prefix: string, core: string]
): TextEditResult | null {
  const spans = targets(text, from, to);
  if (!spans.length) return null;
  let result = text;
  let firstPrefix = 0;
  let lastCore = 0;
  for (const s of [...spans].reverse()) {
    const [prefix, core] = edit(text.slice(s.prefix, s.start), text.slice(s.start, s.end));
    result = splice(result, s.prefix, s.end, prefix + core);
    if (s === spans[spans.length - 1]) lastCore = core.length;
    firstPrefix = prefix.length;
  }
  const last = spans[spans.length - 1];
  const end = last.end + result.length - text.length;
  if (from === to) return { text: result, selectionStart: end, selectionEnd: end };
  // Keep a single note selected without its markings, as clicking on the sheet does.
  const start = spans.length === 1 ? end - lastCore : spans[0].prefix + (from >= spans[0].start ? firstPrefix : 0);
  return { text: result, selectionStart: start, selectionEnd: end };
}

function editCore(text: string, from: number, to: number, edit: (head: string, length: string, tie: string) => string) {
  const res = editNotes(text, from, to, (prefix, core) => {
    const m = core.match(CORE);
    return [prefix, m ? edit(m[1], m[2], m[3]) : core];
  });
  return res && res.text !== text ? res : null;
}

const octaveOf = (marks: string) => marks.split("'").length - marks.split(',').length;
const octaveMarks = (octave: number) => {
  const o = Math.max(-2, Math.min(2, octave));
  return (o < 0 ? ',' : "'").repeat(Math.abs(o));
};

export function macroShiftOctave(text: string, from: number, to: number, delta: 1 | -1) {
  return editCore(text, from, to, (head, length, tie) =>
    head.replace(PITCH, (_, acc = '', degree, marks) => acc + degree + octaveMarks(octaveOf(marks) + delta)) + length + tie);
}

export function macroAdjustUnderlines(text: string, from: number, to: number, delta: 1 | -1) {
  return editCore(text, from, to, (head, length, tie) => {
    const count = length.split('/').length - 1;
    return head + '/'.repeat(Math.max(0, Math.min(3, count + delta))) + length.replaceAll('/', '') + tie;
  });
}

export function macroToggleDot(text: string, from: number, to: number) {
  return editCore(text, from, to, (head, length, tie) =>
    head + length.replaceAll('.', '') + (length.includes('.') ? '' : '.') + tie);
}

export function macroToggleAccidental(text: string, from: number, to: number, accidental: '#' | 'b' | '=') {
  return editCore(text, from, to, (head, length, tie) => {
    let done = false;
    return head.replace(PITCH, (full, acc = '', degree, marks) => {
      if (done) return full;
      done = true;
      return (acc === accidental ? '' : accidental) + degree + marks;
    }) + length + tie;
  });
}

const LETTERS: Record<string, string> = { v: 'pull', u: 'push', T: 'tr', H: 'fermata' };
const EXCLUSIVE = [
  ['pull', 'push', 'pizz'], ['in', 'out', 's1', 's2', 's3', 's4'], ['0', '1', '2', '3', '4'],
  ['pos1', 'pos2', 'pos3', 'pos4', 'pos5', 'upper', 'middle', 'lower'],
  ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'sfz'], ['tu', 'ktu', 'dtu', 'ttu'], ['li', 'lidown']
];

/** Adds, replaces or removes one marking in the text before a note. */
function toggleInPrefix(prefix: string, tag: string): string {
  const known = lookupDecoration(tag);
  if (!known) {
    const text = `"${tag.replace(/^"|"$/g, '')}"`;
    return prefix.includes(text) ? prefix.replace(text, '') : prefix + text;
  }
  const { name } = known;
  const rivals = EXCLUSIVE.find(g => g.includes(name))?.filter(n => n !== name) ?? [];
  let removed = false;
  const drop = (n: string | undefined) => {
    if (n === name) removed = true;
    return n !== undefined && (n === name || rivals.includes(n));
  };
  const pieces = (prefix.match(PIECES) ?? []).map(piece => {
    if (LETTERS[piece]) return drop(LETTERS[piece]) ? '' : piece;
    if (piece[0] !== '!') return piece;
    const names = piece.slice(1, -1).split(/[,，]/).map(n => n.trim()).filter(n => n && !drop(lookupDecoration(n)?.name));
    return names.length ? `!${names.join(',')}!` : '';
  }).filter(Boolean);
  if (removed) return pieces.join('');

  if (name === 'pull' || name === 'push') return pieces.join('') + (name === 'pull' ? 'v' : 'u');
  const group = pieces.findIndex(p => p[0] === '!' && p.slice(1, -1).split(',').every(n => lookupDecoration(n.trim())));
  if (group >= 0) pieces[group] = `${pieces[group].slice(0, -1)},${name}!`;
  else {
    const letter = pieces.findIndex(p => LETTERS[p]);
    pieces.splice(letter < 0 ? pieces.length : letter, 0, `!${name}!`);
  }
  return pieces.join('');
}

export function macroToggleMarking(text: string, from: number, to: number, tag: string): TextEditResult {
  const signs = signsOf(text);
  if (signs?.reads(tag)) return toggleSign(text, from, to, tag, signs);
  if (signs === BLOWN) {
    if (tag === '間') return insertSign(text, from, to, '', signs, '0');
    if (/^長+$/.test(tag)) return holdLonger(text, from, to, tag.length);
    if (tag === '息') return macroToggleMarking(text, from, to, 'breath');
  }
  const edited = editNotes(text, from, to, (prefix, core) => [toggleInPrefix(prefix, tag), core]);
  if (edited) return edited;
  // Nothing to mark: leave header lines alone, otherwise prepare the marking for the next note.
  if (isFieldAt(text, to)) return { text, selectionStart: from, selectionEnd: to };
  return insertAt(text, to, toggleInPrefix('', tag));
}

function isFieldAt(text: string, at: number): boolean {
  const start = text.lastIndexOf('\n', at - 1) + 1;
  const line = text.slice(start).split('\n', 1)[0];
  return Boolean(line.trim()) && !isMusic(line);
}

/** Music must not end up in a header, lyric or comment line; it goes to the end of the score instead. */
function musicPosition(text: string, at: number): [text: string, at: number] {
  if (!isFieldAt(text, at)) return [text, at];
  const result = isFieldAt(text, text.length) ? `${text}\n` : text;
  return [result, result.length];
}

function insertAt(source: string, position: number, snippet: string): TextEditResult {
  const [text, at] = snippet[0] === '\n' ? [source, position] : musicPosition(source, position);
  const cursor = at + snippet.length;
  return { text: splice(text, at, at, snippet), selectionStart: cursor, selectionEnd: cursor };
}

/** Inserts sample notes at the cursor with the part to be replaced selected. */
function insertSample(source: string, position: number, sample: string, from: number, to: number): TextEditResult {
  const [text, at] = musicPosition(source, position);
  return { text: splice(text, at, at, sample), selectionStart: at + from, selectionEnd: at + to };
}

function wrappedInOnePair(s: string): boolean {
  if (!/^\((?![2-9]:).*\)$/s.test(s)) return false;
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(' && !/^\([2-9]:/.test(s.slice(i))) depth++;
    else if (s[i] === ')' && --depth === 0) return i === s.length - 1;
  }
  return false;
}

export function macroToggleSlur(text: string, from: number, to: number): TextEditResult {
  if (from === to || !targets(text, from, to).length) return insertSample(text, to, '(1 2)', 1, 4);
  const selected = text.slice(from, to);
  const body = selected.trim();
  const lead = selected.length - selected.trimStart().length;
  const next = wrappedInOnePair(body) ? body.slice(1, -1) : `(${body})`;
  const start = from + lead;
  return { text: splice(text, start, start + body.length, next), selectionStart: start, selectionEnd: start + next.length };
}

export function macroWrapChord(text: string, from: number, to: number): TextEditResult {
  if (from === to) return insertSample(text, from, '[135]', 1, 4);
  const spans = targets(text, from, to);
  if (!spans.length) return insertSample(text, to, '[135]', 1, 4);
  const cores = spans.map(s => text.slice(s.start, s.end).match(CORE)).filter(m => m !== null);
  const pitches = cores.flatMap(m => m[1].match(PITCH) ?? []);
  if (!pitches.length) return { text, selectionStart: from, selectionEnd: to };
  const [, , length, tie] = cores[0];
  const next = spans.length === 1 && cores[0][1][0] === '['
    ? pitches.map(p => p + length).join(length ? '' : ' ')
    : `[${pitches.join('')}]${length}${tie}`;
  const { start } = spans[0];
  const { end } = spans[spans.length - 1];
  return { text: splice(text, start, end, next), selectionStart: start, selectionEnd: start + next.length };
}

export function macroWrapTriplet(text: string, from: number, to: number): TextEditResult {
  const spans = from === to ? [] : targets(text, from, to);
  if (spans.length < 2) return insertSample(text, to, '(3:5/6/5/', 3, 9);
  const { prefix, start } = spans[0];
  const { end } = spans[spans.length - 1];
  const before = text.slice(prefix, start);
  const opened = before.match(/\([2-9]:(?:\d?:){0,2}/);
  const next = opened ? before.replace(opened[0], '') : `(3:${spans.length === 3 ? '' : `2:${spans.length}:`}${before}`;
  const shift = next.length - before.length;
  return { text: splice(text, prefix, start, next), selectionStart: prefix, selectionEnd: end + shift };
}

export function macroWrapHairpin(text: string, from: number, to: number, type: 'cresc' | 'dim'): TextEditResult {
  const [open, close] = type === 'cresc' ? ['!<(!', '!<)!'] : ['!>(!', '!>)!'];
  const spans = from === to ? [] : targets(text, from, to);
  if (spans.length < 2) {
    const sample = type === 'cresc' ? `${open}1 2 3 ${close}5` : `${open}5 3 2 ${close}1`;
    return insertSample(text, to, sample, 0, sample.length);
  }
  const first = spans[0];
  const last = spans[spans.length - 1];
  const head = text.slice(first.prefix, first.start);
  const tail = text.slice(last.prefix, last.start);
  const remove = head.includes(open) && tail.includes(close);
  const newTail = remove ? tail.replace(close, '') : close + tail;
  const newHead = remove ? head.replace(open, '') : open + head;
  const result = splice(splice(text, last.prefix, last.start, newTail), first.prefix, first.start, newHead);
  return { text: result, selectionStart: first.prefix, selectionEnd: last.end + result.length - text.length };
}

/** The toolbar has a shorthand of its own for snippets, such as `S:` for a section, which is turned into jianpu text here. */
function translateSnippet(snippet: string): string {
  return snippet
    .replace(/\[(segno|coda|to coda|fine|dc al fine|ds al coda|segue|attacca)\]/g, (_, mark: string) =>
      `!${mark.replace('to coda', 'tocoda').replace(/^d([cs]) /, (_m, c: string) => `D.${c.toUpperCase()}. `)}!`)
    .replace(':||:', '::')
    .replace(/^\nS:/, '\nP:')
    .replace(/^\nL:/, '\nw:')
    .replace(/\{([^}]*)\}/g, '"$1"');
}

export function macroInsertSnippet(text: string, from: number, to: number, raw: string): TextEditResult {
  const signs = signsOf(text);
  const sign = signs && raw.match(/^\{([^}]*)\}\s*$/)?.[1];
  if (sign && signs.reads(sign)) return insertSign(text, from, to, sign, signs);
  if (sign && signs === BLOWN && /^(?:間|息|長+)$/.test(sign)) return macroToggleMarking(text, from, to, sign);
  const snippet = translateSnippet(raw);
  if (from !== to) {
    // With notes selected, go in front of or behind them rather than overwrite.
    const spans = targets(text, from, to);
    if (spans.length) {
      if (/^(?:\[\d|!(?:segno|coda)!)/.test(snippet.trim())) return insertAt(text, spans[0].prefix, snippet);
      return insertAt(text, Math.max(to, spans[spans.length - 1].end), snippet);
    }
  }
  if (from === to || isFieldAt(text, from)) return insertAt(text, to, snippet);
  return { ...insertAt(text, from, snippet), text: splice(text, from, to, snippet) };
}

export function macroInsertGraceNote(text: string, from: number, to: number, pitch = '5'): TextEditResult {
  const target = targets(text, from, to)[0];
  if (!target) return insertSample(text, to, `{${pitch}}`, 1, 1 + pitch.length);
  const prefix = text.slice(target.prefix, target.start);
  const existing = prefix.match(/\{[^}]*\}(?=[^{]*$)/);
  if (existing) return insertSample(text, target.prefix + existing.index! + existing[0].length - 1, pitch, 0, pitch.length);
  // Bow strokes stay next to the note.
  const at = target.start - (/[uv]$/.test(prefix) ? 1 : 0);
  return insertSample(text, at, `{${pitch}}`, 1, 1 + pitch.length);
}

// ---- Guqin 减字 and shakuhachi fingerings, which live in q: lines ----

/** How the signs of an instrument are read and combined. */
interface Signs {
  reads: (token: string) => boolean;
  /** Adds a part to a token, or takes it out. */
  toggle: (token: string, part: string, register?: ShakuhachiRegister) => string;
}

/** Undefined unless every part can be read. Pinyin is left out because it also names other instruments' markings. */
function readJianzi(token: string): Jianzi | undefined {
  if (!/[\u4e00-\u9fff]/.test(token)) return undefined;
  const score = parse(`x\nq: ${token.replace(/\s/g, '')}`);
  const [line] = score.blocks;
  if (score.diagnostics.some(d => d.severity === 'error') || line?.kind !== 'music') return undefined;
  return line.measures.flatMap(m => m.items).find((i): i is Note => i.kind === 'note')?.jianzi;
}

const isPlucked = (part: string) => {
  const j = readJianzi(part);
  return Boolean(j && (j.sound || j.stroke || j.strings.length));
};
const RIVALS = [/^[绰注]$/, /^[吟猱]$/, /^上/, /^下/];

/** Undefined unless either school can read it. Only signs count, because rōmaji also names other instruments' markings. */
function readBlown(part: string): Shakuhachi | undefined {
  if (!/[\u3040-\u30ff\u4e00-\u9fff]/.test(part)) return undefined;
  for (const school of ['kinko', 'tozan']) {
    const [line] = parse(`I:instrument shakuhachi\nI:school ${school}\nx\nq: ${part}`).blocks;
    const note = line?.kind === 'music' ? line.measures[0]?.items[0] : undefined;
    const read = note?.kind === 'note' ? note.shakuhachi : undefined;
    if (read?.name || read?.techniques.length) return read;
  }
  return undefined;
}

const REGISTERS: Record<ShakuhachiRegister, string> = { otsu: '乙', kan: '甲', daikan: '大甲' };
const REGISTER = /^(?:大甲|甲|乙)/;
const PITCH_MARK = /(?:大メ|中メ|中|メ|カ|半)$/;
const isBlown = (part: string) => Boolean(readBlown(part)?.name);
const splitParts = (token: string) => token.split(/[,，]/).filter(Boolean);

function toggleBlownPart(token: string, part: string, register?: ShakuhachiRegister): string {
  const parts = splitParts(token);
  if (part.replace(PITCH_MARK, '') === '') {
    // メ and the like belong to the fingering that is there.
    return parts.map(p => {
      if (!isBlown(p)) return p;
      const marked = p.replace(PITCH_MARK, '') + (p.match(PITCH_MARK)?.[0] === part ? '' : part);
      return isBlown(marked) ? marked : p;
    }).join(',');
  }
  if (!isBlown(part)) return (parts.includes(part) ? parts.filter(p => p !== part) : [...parts, part]).join(',');
  const others = parts.filter(p => !isBlown(p));
  const wanted = readBlown(part)!.register;
  const same = parts.some(p => isBlown(p) && p.replace(REGISTER, '') === part.replace(REGISTER, '')) && (!wanted || wanted === register);
  return (same ? others : [part, ...others]).join(',');
}

const BLOWN: Signs = { reads: t => PITCH_MARK.test(t) && t.replace(PITCH_MARK, '') === '' || Boolean(readBlown(t)), toggle: toggleBlownPart };
const JIANZI: Signs = { reads: t => Boolean(readJianzi(t)), toggle: (token, part) => toggleJianziPart(token, part) };

function signsOf(text: string): Signs | undefined {
  const instrument = parse(text).header.settings.instrument ?? '';
  return /guqin|古琴/i.test(instrument) ? JIANZI : /shakuhachi|尺八/i.test(instrument) ? BLOWN : undefined;
}

function toggleJianziPart(token: string, part: string): string {
  const parts = token.split(/[,，]/).filter(Boolean);
  if (parts.includes(part)) return parts.filter(p => p !== part).join(',');
  if (isPlucked(part)) return [part, ...parts.filter(p => !isPlucked(p))].join(',');
  const rivals = RIVALS.find(r => r.test(part));
  return [...parts.filter(p => !rivals?.test(p)), part].join(',');
}

const musicLines = (text: string) => parse(text).blocks.filter((b): b is MusicLine => b.kind === 'music');

const tokenOf = (note: Note) => note.jianzi?.text ?? note.shakuhachi?.text ?? '';

/** Notes that take a sign: everything but rests. */
const playedNotes = (line: MusicLine) =>
  line.measures.map(m => m.items.filter((i): i is Note => i.kind === 'note' && (i.pitches.length > 0 || i.placeholder === true)));

/** The q: lines that belong to a line of music, as offsets into the text. */
function signLines(text: string, line: MusicLine): { start: number; end: number }[] {
  const found: { start: number; end: number }[] = [];
  let start = text.indexOf('\n', line.source.end) + 1;
  while (start > 0 && start < text.length) {
    const next = text.indexOf('\n', start);
    const end = next < 0 ? text.length : next;
    const content = text.slice(start, end);
    if (isMusic(content)) break;
    if (/^\s*q:/.test(content)) found.push({ start, end });
    start = end + 1;
  }
  return found;
}

/** Rewrites the signs under one line of music. Everything up to the end of the music keeps its place. */
function editSigns(text: string, line: MusicLine, edit: (note: Note, token: string) => string): string {
  const bars = playedNotes(line).map(notes => notes.map(n => edit(n, tokenOf(n)) || '_').join(' '));
  const row = bars.join(' | ').replace(/(?:\s*[_|])+\s*$/, '');
  let result = text;
  const [first, ...others] = signLines(text, line);
  for (const o of others.reverse()) result = splice(result, o.start - 1, o.end, '');
  if (first) return row ? splice(result, first.start, first.end, `q: ${row}`) : splice(result, first.start - 1, first.end, '');
  const next = text.indexOf('\n', line.source.end);
  const at = next < 0 ? text.length : next;
  return row ? splice(result, at, at, `\nq: ${row}`) : result;
}

const allPlayed = (text: string) => musicLines(text).flatMap(line => playedNotes(line).flat().map(note => ({ line, note })));

/** The register each played note is in. */
function registersIn(text: string): (ShakuhachiRegister | undefined)[] {
  const registers = shakuhachiRegisters(parse(text));
  return allPlayed(text).map(({ note }) => registers.get(note.id));
}

function editSign(text: string, index: number, edit: (token: string) => string): string {
  const { line, note } = allPlayed(text)[index];
  return editSigns(text, line, (n, token) => (n === note ? edit(token) : token));
}

const withRegister = (token: string, sign: string) =>
  splitParts(token).map(p => (isBlown(p) ? sign + p.replace(REGISTER, '') : p)).join(',');

/**
 * 乙 and 甲 hold until the next sign, so changing one note would move those after it. This writes a sign where it is
 * needed to keep `wanted`, and leaves it out of the notes just `edited` where it says nothing new.
 */
function keepRegisters(text: string, wanted: (ShakuhachiRegister | undefined)[], edited: number[]): string {
  let result = text;
  for (const i of edited) {
    const register = registersIn(result)[i];
    if (!register) continue;
    const shorter = editSign(result, i, token => withRegister(token, ''));
    if (registersIn(shorter)[i] === register) result = shorter;
  }
  for (let left = wanted.length; left > 0; left--) {
    const now = registersIn(result);
    const i = now.findIndex((r, n) => r && wanted[n] && r !== wanted[n]);
    if (i < 0) break;
    result = editSign(result, i, token => withRegister(token, REGISTERS[wanted[i]!]));
  }
  return result;
}

/** Changes the signs of the chosen notes. */
function toggleOn(text: string, chosen: (note: Note) => boolean, part: string, signs: Signs): string {
  const before = signs === BLOWN ? registersIn(text) : [];
  const played = allPlayed(text);
  const edited = played.flatMap(({ note }, i) => (chosen(note) ? [i] : []));
  let result = text;
  for (const line of [...new Set(edited.map(i => played[i].line))].reverse()) {
    result = editSigns(result, line, (n, token) =>
      (chosen(n) ? signs.toggle(token, part, before[played.findIndex(p => p.note === n)]) : token));
  }
  if (signs !== BLOWN) return result;
  const moved = isBlown(part);
  return keepRegisters(result, before.map((r, i) => (moved && edited.includes(i) ? undefined : r)), moved ? edited : []);
}

/** Adds dashes after the notes. */
function holdLonger(text: string, from: number, to: number, beats: number): TextEditResult {
  let result = text;
  for (const { end } of targets(text, from, to).reverse()) {
    const at = end + text.slice(end).match(/^(?:[ \t]*-)*/)![0].length;
    result = splice(result, at, at, ' -'.repeat(beats));
  }
  return { text: result, selectionStart: from, selectionEnd: from === to ? to : to + (result.length - text.length) };
}

function toggleSign(text: string, from: number, to: number, part: string, signs: Signs): TextEditResult {
  const same = { selectionStart: from, selectionEnd: to };
  const lines = musicLines(text);
  const under = lines.flatMap(line => signLines(text, line).filter(q => q.start <= from && from <= q.end).map(q => ({ line, q })))[0];
  if (under) {
    // Inside a q: line, the token at the cursor changes.
    const before = text.slice(under.q.start, from).replace(/^\s*q:/, '');
    const bar = before.replace(/^\s*\|/, '').split('|').length - 1;
    const notes = playedNotes(under.line);
    const inBar = before.slice(before.lastIndexOf('|') + 1);
    const index = Math.max(0, (inBar.match(/\S+/g)?.length ?? 0) - (/\s$/.test(inBar) && /^\S/.test(text.slice(from)) ? 0 : 1));
    const target = notes[bar]?.[index];
    if (!target) return { text, ...same };
    const result = toggleOn(text, n => n.source.start === target.source.start, part, signs);
    // Stay behind the token that changed, so that the next button goes to the same one.
    const row = result.slice(under.q.start).split('\n', 1)[0];
    let seen = -1;
    let cursor = under.q.start + row.length;
    let inRow = 0;
    for (const m of row.matchAll(/\||[^\s|]+/g)) {
      if (m.index === 0) continue; // "q:"
      if (m[0] === '|') {
        inRow++;
        seen = -1;
      } else if (++seen === index && inRow === bar) {
        cursor = under.q.start + m.index + m[0].length;
        break;
      }
    }
    return { text: result, selectionStart: cursor, selectionEnd: cursor };
  }
  const chosen = targets(text, from, to);
  const starts = new Set(chosen.map(t => t.start));
  const result = toggleOn(text, n => starts.has(n.source.start), part, signs);
  if (from === to || !chosen.length) return { text: result, ...same };
  // The q: lines in between may have grown; the notes themselves have not.
  const last = chosen[chosen.length - 1];
  const moved = noteSpans(result)[noteSpans(text).findIndex(s => s.start === last.start)].end - last.end;
  return { text: result, selectionStart: from, selectionEnd: to + moved };
}

/** Adds an `x` with its sign, or a rest: at the cursor, or at the end of the nearest line of music when that is not in the music. */
function insertSign(source: string, from: number, to: number, token: string, signs: Signs, note = 'x'): TextEditResult {
  let text = source;
  const selected = from === to ? undefined : targets(source, from, to).at(-1);
  let at = selected?.end ?? to;
  const lineStart = text.lastIndexOf('\n', at - 1) + 1;
  const inMusic = isMusic(text.slice(lineStart).split('\n', 1)[0]);
  if (!inMusic) {
    const lines = musicLines(text);
    const above = lines.filter(l => l.source.end <= at).at(-1) ?? lines.at(-1);
    const between = above && text.slice(above.source.end, at);
    if (above && !(between && /\n[ \t]*$/.test(between) && !isFieldAt(text, at))) at = above.source.end;
    else [text, at] = musicPosition(text, at);
  }
  const lead = at > 0 && !/[\s([]/.test(text[at - 1]) ? ' ' : '';
  const trail = /^[^\s)\]]/.test(text.slice(at)) ? ' ' : '';
  const start = at + lead.length;
  const withNote = splice(text, at, at, `${lead}${note}${trail}`);
  const line = musicLines(withNote).find(l => l.source.start <= start && start < l.source.end);
  const old = musicLines(text).find(l => l.source.start <= at && at <= l.source.end);
  if (!line) return { text, selectionStart: at, selectionEnd: at };
  // Read the signs before the new note pushed them along.
  const known = new Map(old ? playedNotes(old).flat().map(n => [n.source.start, tokenOf(n)]) : []);
  const inserted = lead.length + 1 + trail.length;
  let result = editSigns(withNote, line, n => (n.source.start === start ? token.replace(/\s/g, '')
    : known.get(n.source.start > start ? n.source.start - inserted : n.source.start) ?? ''));
  if (signs === BLOWN && token) {
    const index = allPlayed(result).findIndex(p => p.note.source.start === start);
    const wanted = registersIn(text);
    wanted.splice(index, 0, undefined);
    result = keepRegisters(result, wanted, [index]);
  }
  return { text: result, selectionStart: start + 1, selectionEnd: start + 1 };
}

// ---- Header fields ----

/** Replaces a header line, or adds it after the last line starting with one of `after`. `null` removes it. */
function setField(text: string, field: string, value: string | null, after: string[]): string {
  const lines = text.split('\n');
  const firstMusic = lines.findIndex(isMusic);
  const headerEnd = firstMusic < 0 ? lines.length : firstMusic;
  const matches = (line: string, name: string) => line.trimStart().toLowerCase().startsWith(name.toLowerCase());
  const at = lines.findIndex((line, i) => i < headerEnd && matches(line, field));
  if (value === null) return at < 0 ? text : lines.filter((_, i) => i !== at).join('\n');
  if (at >= 0) lines[at] = field + value;
  else {
    let previous = -1;
    for (let i = 0; i < headerEnd; i++) if (after.some(name => matches(lines[i], name))) previous = i;
    lines.splice(previous + 1, 0, field + value);
  }
  return lines.join('\n');
}

const BEFORE_KEY = ['X:', 'T:', 'C:', 'Z:', 'I:', 'U:', 'V:'];
const setSetting = (text: string, name: string, value: string | null) =>
  setField(text, `I:${name} `, value, ['X:', 'T:', 'C:', 'Z:', 'I:']);

export function macroSetTempo(text: string, bpm: number, expression?: string): string {
  const words = (expression ?? parse(text).header.tempo?.text ?? '').trim().replaceAll('"', '”');
  return setField(text, 'Q:', `${words ? `"${words}" ` : ''}${bpm}`, [...BEFORE_KEY, 'K:', 'M:']);
}

export function macroSetKey(text: string, target: string): string {
  const info = getErhuKeyInfo(target);
  const result = setField(text, 'K:', info.key, BEFORE_KEY);
  const instrument = parse(text).header.settings.instrument ?? 'erhu';
  if (/erhu|二胡/i.test(instrument)) return setSetting(result, 'strings', info.strings);
  // 正调 is C D F G A c d in any key, and only spells 5-6-1-2-3-5-6 in F.
  return /guqin|古琴/i.test(instrument) && /正调|^5-6-1-2-3-5-6$/.test(parse(text).header.settings.strings ?? '')
    ? setSetting(result, 'strings', info.key === 'F' ? STANDARD_TUNING : '正调') : result;
}

export const macroTransposeKey = (text: string, semitones: number) =>
  macroSetKey(text, transposeKeyName(parse(text).header.key, semitones));

const STANDARD_TUNING = '正调 5-6-1-2-3-5-6';

export function macroSetInstrument(text: string, instrument: InstrumentType): string {
  const wind = instrument === 'dizi' || instrument === 'xiao';
  let result = setSetting(text, 'instrument', instrument);
  const flute = parse(text).header.settings.flute;
  const isLength = /\d尺|尺[八\d]|[一二]尺/.test(flute ?? '');
  if (instrument === 'shakuhachi') {
    result = setSetting(result, 'flute', isLength ? flute! : '1.8尺 (D)');
    result = setSetting(result, 'school', parse(text).header.settings.school ?? 'kinko');
  } else {
    result = setSetting(result, 'flute', wind && !isLength ? flute ?? null : null);
    result = setSetting(result, 'school', null);
  }
  result = setSetting(result, 'fingering', wind ? parse(text).header.settings.fingering ?? '筒音作5' : null);
  if (instrument === 'guqin') return setSetting(result, 'strings', parse(text).header.key === 'F' ? STANDARD_TUNING : '正调');
  return setSetting(result, 'strings',
    instrument === 'erhu' ? getErhuKeyInfo(parse(text).header.key).strings : instrument === 'pipa' ? 'A-d-e-a' : null);
}

/** Puts the fingerings into the other school's signs, so that the music stays the same. */
export function macroSetShakuhachiSchool(text: string, school: ShakuhachiSchool): string {
  const tokens = respellShakuhachi(parse(text), school);
  let result = text;
  for (const line of musicLines(text).reverse()) {
    if (signLines(text, line).length) result = editSigns(result, line, (n, token) => tokens.get(n.id) ?? token);
  }
  return setSetting(result, 'school', school);
}

/** On another flute the same fingerings, and so the same digits, sound higher or lower. */
export function macroSetShakuhachiLength(text: string, label: string): string {
  const { settings, key } = parse(text).header;
  const change = getShakuhachiLengthInfo(label).roMidi - getShakuhachiLengthInfo(settings.flute).roMidi;
  let result = setSetting(text, 'flute', label.trim());
  if (!change) return result;
  const tonic = (name: string) => getErhuKeyInfo(name).tonicMidi;
  const newKey = transposeKeyName(key, change);
  result = setField(result, 'K:', newKey, BEFORE_KEY)
    .replace(/\[K:\s*([^\]]+)\]/g, (_, k: string) => `[K:${transposeKeyName(k.trim(), change)}]`);
  // The key table wraps around, so 1 may have ended up an octave away.
  return shiftDigits(result, Math.round((tonic(key) + change - tonic(newKey)) / 12) * 7);
}

export const macroSetFingering = (text: string, fingering: string) =>
  fingering.trim() ? setSetting(text, 'fingering', fingering.trim()) : text;

export const macroSetRhythmMode = (text: string, mode: 'free' | 'metrical') =>
  setField(text, 'M:', mode === 'free' ? 'none' : '4/4', [...BEFORE_KEY, 'K:']);

// ---- Whole score ----

const mapMusic = (text: string, edit: (line: string) => string) =>
  text.split('\n').map(line => (isMusic(line) ? edit(line) : line)).join('\n');

/** Moves the digits by steps of the scale, and 减字 and shakuhachi fingerings with them. */
export function macroShiftScaleDegrees(text: string, steps: number): string {
  if (steps === 0 || !signsOf(text)) return shiftDigits(text, steps);
  const moved = shiftFingerings(parse(text), steps);
  let result = text;
  // An x that can no longer be played as written becomes digits, which then move with the others.
  for (const { note } of allPlayed(text).sort((a, b) => b.note.source.start - a.note.source.start)) {
    if (!note.placeholder || !moved.get(note.id)?.unplayable) continue;
    const digits = note.pitches.map(p => (p.accidental ?? '') + p.degree + octaveMarks(p.octave)).join('');
    if (digits) result = splice(result, note.source.start, note.source.start + 1, note.pitches.length > 1 ? `[${digits}]` : digits);
  }
  for (const line of musicLines(result).reverse()) {
    if (signLines(result, line).length) result = editSigns(result, line, (n, token) => moved.get(n.id)?.token ?? token);
  }
  return shiftDigits(result, steps);
}

function shiftDigits(text: string, steps: number): string {
  if (steps === 0) return text;
  const tokens = new RegExp(`${NOT_NOTES}|${PITCH.source}`, 'g');
  return mapMusic(text, line => line.replace(tokens, (full, acc = '', degree, marks) => {
    if (degree === undefined) return full;
    const step = octaveOf(marks) * 7 + Number(degree) - 1 + steps;
    return acc + (((step % 7) + 7) % 7 + 1) + octaveMarks(Math.floor(step / 7));
  }));
}

export function macroTidyFormatting(text: string): string {
  const tokens = new RegExp(`(${NOT_NOTES})|\\s*(:\\|\\|:|:\\|:|::|\\|\\]|\\|\\||\\|:|:\\||\\|)\\s*|\\s+`, 'g');
  return mapMusic(text, line => line.trim()
    .replace(tokens, (_, keep, bar) => keep ?? (bar ? ` ${bar} ` : ' '))
    .replace(/\((?=\s)\s+/g, '(').replace(/\s+\)/g, ')').trim());
}
