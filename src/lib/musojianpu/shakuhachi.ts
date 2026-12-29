/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shakuhachi (尺八) Kinko-ryu (琴古流), Tozan-ryu (都山流), and Jin Nyodo (神如道)
 * fingerings, flute lengths, and pitches for playback.
 */

import {
  AccidentalType,
  ShakuhachiBendType,
  ShakuhachiMeriKari,
  ShakuhachiNoteData,
  ShakuhachiPitchName,
  ShakuhachiRegister,
  ShakuhachiSchool,
  ShakuhachiTechnique
} from './types.ts';
import { parse } from 'musojianpu';
import { getErhuKeyInfo } from './erhuKeys.ts';

export interface ShakuhachiLengthInfo {
  code: string;        // e.g. "1.8"
  label: string;       // e.g. "1.8尺 (D)"
  kanjiLabel: string;  // e.g. "一尺八寸管"
  roMidi: number;      // Fundamental Ro (ロ) MIDI note (1.8 shaku = D4 = 62)
  keyNote: string;     // Fundamental pitch name
}

export const SHAKUHACHI_LENGTHS: ShakuhachiLengthInfo[] = [
  { code: '1.6', label: '1.6尺 (E)', kanjiLabel: '一尺六寸管', roMidi: 64, keyNote: 'E' },
  { code: '1.7', label: '1.7尺 (Eb)', kanjiLabel: '一尺七寸管', roMidi: 63, keyNote: 'Eb' },
  { code: '1.8', label: '1.8尺 (D)', kanjiLabel: '一尺八寸管', roMidi: 62, keyNote: 'D' },
  { code: '1.9', label: '1.9尺 (Db)', kanjiLabel: '一尺九寸管', roMidi: 61, keyNote: 'Db' },
  { code: '2.0', label: '2.0尺 (C)', kanjiLabel: '二尺管', roMidi: 60, keyNote: 'C' },
  { code: '2.1', label: '2.1尺 (B)', kanjiLabel: '二尺一寸管', roMidi: 59, keyNote: 'B' },
  { code: '2.2', label: '2.2尺 (Bb)', kanjiLabel: '二尺二寸管', roMidi: 58, keyNote: 'Bb' },
  { code: '2.3', label: '2.3尺 (A)', kanjiLabel: '二尺三寸管', roMidi: 57, keyNote: 'A' },
  { code: '2.4', label: '2.4尺 (Ab)', kanjiLabel: '二尺四寸管', roMidi: 56, keyNote: 'Ab' },
  { code: '2.5', label: '2.5尺 (G)', kanjiLabel: '二尺五寸管', roMidi: 55, keyNote: 'G' }
];

export type HoleState = 'closed' | 'open' | 'half';

export interface ShakuhachiFingeringMeta {
  id: ShakuhachiPitchName;
  kinko: string;
  tozan: string;
  romaji: string;
  /** Semitone offset above Otsu Ro (D4=0) before register/meri adjustment */
  baseSemitone: number;
  /** Default register if none explicitly given */
  defaultRegister: ShakuhachiRegister;
  /** 5 holes: [thumb5, hole4, hole3, hole2, hole1] from top to bottom */
  holes: [HoleState, HoleState, HoleState, HoleState, HoleState];
  pitch18: string;
  description: string;
}

export const SHAKUHACHI_FINGERING_TABLE: Record<ShakuhachiPitchName, ShakuhachiFingeringMeta> = {
  ro: {
    id: 'ro',
    kinko: 'ロ',
    tozan: 'ロ',
    romaji: 'Ro',
    baseSemitone: 0,
    defaultRegister: 'otsu',
    holes: ['closed', 'closed', 'closed', 'closed', 'closed'],
    pitch18: 'D4 / D5',
    description: 'All 5 holes closed — fundamental tonic of the shakuhachi'
  },
  tsu: {
    id: 'tsu',
    kinko: 'ツ',
    tozan: 'ツ',
    romaji: 'Tsu',
    baseSemitone: 3,
    defaultRegister: 'otsu',
    holes: ['closed', 'closed', 'closed', 'closed', 'open'],
    pitch18: 'F4 / F5',
    description: 'Hole 1 open; meri gives E (ツ中メ) and Eb (ツ大メ)'
  },
  re: {
    id: 're',
    kinko: 'レ',
    tozan: 'レ',
    romaji: 'Re',
    baseSemitone: 5,
    defaultRegister: 'otsu',
    holes: ['closed', 'closed', 'closed', 'open', 'open'],
    pitch18: 'G4 / G5',
    description: 'Holes 1 & 2 open; meri gives F# (レメ)'
  },
  u: {
    id: 'u',
    kinko: 'ウ',
    tozan: 'レ',
    romaji: 'U',
    baseSemitone: 4,
    defaultRegister: 'otsu',
    holes: ['closed', 'closed', 'closed', 'open', 'closed'],
    pitch18: 'F#4 / G4(dark)',
    description: 'Kinko dark timbre fingering (hole 2 open, hole 1 closed)'
  },
  ru: {
    id: 'ru',
    kinko: 'ル',
    tozan: 'レ',
    romaji: 'Ru',
    baseSemitone: 4,
    defaultRegister: 'otsu',
    holes: ['closed', 'closed', 'open', 'closed', 'open'],
    pitch18: 'F#4',
    description: 'Kinko alternate shaded fingering (holes 1 & 3 open)'
  },
  chi: {
    id: 'chi',
    kinko: 'チ',
    tozan: 'チ',
    romaji: 'Chi',
    baseSemitone: 7,
    defaultRegister: 'otsu',
    holes: ['closed', 'closed', 'open', 'open', 'open'],
    pitch18: 'A4 / A5',
    description: 'Holes 1, 2 & 3 open; meri gives Ab (チメ)'
  },
  ri: {
    id: 'ri',
    kinko: 'リ',
    tozan: 'ハ',
    romaji: 'Ri / Ha',
    baseSemitone: 10,
    defaultRegister: 'otsu',
    holes: ['closed', 'open', 'open', 'open', 'open'],
    pitch18: 'C5 / C6',
    description: 'Holes 1–4 open, thumb closed (Kinko リ · Tozan ハ)'
  },
  ha: {
    id: 'ha',
    kinko: 'ハ',
    tozan: 'ハ',
    romaji: 'Ha',
    baseSemitone: 10,
    defaultRegister: 'otsu',
    holes: ['closed', 'open', 'open', 'open', 'open'],
    pitch18: 'C5 / C6',
    description: 'Tozan primary C fingering / Kinko alternate C fingering'
  },
  i: {
    id: 'i',
    kinko: 'イ',
    tozan: 'ハ',
    romaji: 'I',
    baseSemitone: 9,
    defaultRegister: 'otsu',
    holes: ['open', 'closed', 'open', 'open', 'open'],
    pitch18: 'B4 / Bb4',
    description: 'Thumb open, hole 4 closed — shaded B/Bb fingering'
  },
  hi: {
    id: 'hi',
    kinko: 'ヒ',
    tozan: 'ヒ',
    romaji: 'Hi',
    baseSemitone: 12,
    defaultRegister: 'kan',
    holes: ['open', 'open', 'open', 'open', 'open'],
    pitch18: 'D5 / D6',
    description: 'Upper octave / Dai-kan high D (all holes open or overblown)'
  },
  pi: {
    id: 'pi',
    kinko: 'ヒ',
    tozan: 'ピ',
    romaji: 'Pi',
    baseSemitone: 12,
    defaultRegister: 'daikan',
    holes: ['open', 'open', 'closed', 'open', 'open'],
    pitch18: 'D6',
    description: 'Tozan Dai-kan (大甲) high register D6'
  },
  ta: {
    id: 'ta',
    kinko: 'タ',
    tozan: 'タ',
    romaji: 'Ta',
    baseSemitone: 15,
    defaultRegister: 'daikan',
    holes: ['open', 'closed', 'closed', 'open', 'closed'],
    pitch18: 'F6',
    description: 'Dai-kan extreme upper register F6'
  }
};

export const SHAKUHACHI_BEND_LABELS: Record<
  ShakuhachiBendType,
  { jp: string; shortJp: string; romaji: string; en: string }
> = {
  nayashi: { jp: '萎し', shortJp: '萎', romaji: 'Nayashi', en: 'Start flat in meri & bloom smoothly up into pitch' },
  'suri-up': { jp: '擦り上げ', shortJp: '擦↑', romaji: 'Suri-age', en: 'Smooth upward finger/chin glide' },
  'suri-down': { jp: '擦り下げ', shortJp: '擦↓', romaji: 'Suri-sage', en: 'Smooth downward finger/chin glide' },
  merikomi: { jp: 'メリ込み', shortJp: 'メ込', romaji: 'Merikomi', en: 'Dip smoothly downward into meri at tone tail' },
  sori: { jp: '反り', shortJp: '反', romaji: 'Sori', en: 'Expressive upward scoop then release' },
  otoshi: { jp: '落とし', shortJp: '落', romaji: 'Otoshi', en: 'Jin Nyodo sharp downward angle drop-off' }
};

export const SHAKUHACHI_TECHNIQUE_LABELS: Record<
  ShakuhachiTechnique,
  { jp: string; shortJp: string; romaji: string; en: string }
> = {
  atari: { jp: '当り', shortJp: 'ア', romaji: 'Atari', en: 'Crisp finger articulation accent' },
  uchi: { jp: '打ち', shortJp: '打', romaji: 'Uchi', en: 'Quick finger tap on lower hole' },
  oshi: { jp: '押し', shortJp: '押', romaji: 'Oshi', en: 'Finger press/pop from above' },
  yuri: { jp: 'ユリ', shortJp: 'ユ', romaji: 'Yuri', en: 'Head vibrato (pitch/timbre wave)' },
  yokoyuri: { jp: '横ユリ', shortJp: '横ユ', romaji: 'Yoko-yuri', en: 'Horizontal head vibrato' },
  tateyuri: { jp: '縦ユリ', shortJp: '縦ユ', romaji: 'Tate-yuri', en: 'Vertical chin meri-kari vibrato' },
  mawashi: { jp: '回しユリ', shortJp: '回ユ', romaji: 'Mawashi-yuri', en: 'Circular head vibrato' },
  korokoro: { jp: 'コロコロ', shortJp: 'コロ', romaji: 'Korokoro', en: 'Characteristic bamboo warble on holes 1 & 2' },
  karakara: { jp: 'カラカラ', shortJp: 'カラ', romaji: 'Karakara', en: 'Rapid finger rattle on hole 1' },
  komi: { jp: 'コミ吹き', shortJp: 'コミ', romaji: 'Komi-buki', en: 'Pulsating abdominal breath pushes' },
  muraiki: { jp: 'ムラ息', shortJp: 'ムラ', romaji: 'Muraiki', en: 'Explosive breathy wind-rush tone' },
  tamane: { jp: '玉音', shortJp: '玉', romaji: 'Tamane', en: 'Flutter-tongue / throat-rolled trill' },
  kiri: { jp: '切り', shortJp: '切', romaji: 'Kiri', en: 'Crisp breath cutoff' },
  breath: { jp: '息継ぎ', shortJp: '∨', romaji: 'Ikitsugi', en: 'Breath intake / phrase break' },
  ma: { jp: '間', shortJp: '〇', romaji: 'Ma', en: 'Contemplative silence / resonant space' },
  suri: { jp: 'スリ', shortJp: 'スリ', romaji: 'Suri', en: 'Legato sliding transition' }
};

export const SHAKUHACHI_MERIKARI_LABELS: Record<
  ShakuhachiMeriKari,
  { kinko: string; tozan: string; en: string; semitoneDelta: number }
> = {
  meri: { kinko: 'メ', tozan: 'メ', en: 'Meri (-1 st)', semitoneDelta: -1 },
  chumeri: { kinko: '中', tozan: '中メ', en: 'Chū-meri (-1 st)', semitoneDelta: -1 },
  daimeri: { kinko: '大メ', tozan: '大メ', en: 'Dai-meri (-2 st)', semitoneDelta: -2 },
  kari: { kinko: 'カ', tozan: 'カ', en: 'Kari (+1 st)', semitoneDelta: 1 }
};

/**
 * Resolves shakuhachi tube length metadata from the `I:flute` header (defaults to 1.8尺 D4).
 */
export function getShakuhachiLengthInfo(fluteKey?: string): ShakuhachiLengthInfo {
  if (fluteKey) {
    const match = fluteKey.match(/(1\.[6-9]|2\.[0-5])/);
    if (match) {
      const found = SHAKUHACHI_LENGTHS.find(l => l.code === match[1]);
      if (found) return found;
    }
    const lower = fluteKey.toLowerCase();
    if (lower.includes('二尺管') || lower.includes('2尺')) {
      return SHAKUHACHI_LENGTHS.find(l => l.code === '2.0')!;
    }
    if (lower.includes('一尺六寸')) return SHAKUHACHI_LENGTHS[0];
    if (lower.includes('一尺八寸')) return SHAKUHACHI_LENGTHS[2];
    if (lower.includes('二尺一寸')) return SHAKUHACHI_LENGTHS[5];
    if (lower.includes('二尺二寸')) return SHAKUHACHI_LENGTHS[6];
    if (lower.includes('二尺四寸')) return SHAKUHACHI_LENGTHS[8];
  }
  return SHAKUHACHI_LENGTHS[2]; // Standard 1.8尺 (D4 = MIDI 62)
}

/** The fingerings of each school. Their pitches come from the `musojianpu` package. */
export interface ShakuhachiCard {
  token: string;
  romaji: string;
  /** Set for fingerings that belong to one register. */
  register?: ShakuhachiRegister;
  /** Thumb hole first, then holes 4 to 1. Kinko after Masayuki Koga's chart, Tozan after John Kaizan Neptune's. */
  holes: ShakuhachiFingeringMeta['holes'];
  description: string;
}

const holes = (pattern: string) =>
  [...pattern].map(h => (h === '●' ? 'closed' : h === '○' ? 'open' : 'half')) as ShakuhachiFingeringMeta['holes'];

const SHARED_CARDS: ShakuhachiCard[] = [
  { token: 'ロ', romaji: 'Ro', holes: holes('●●●●●'), description: 'All holes closed' },
  { token: 'ツ', romaji: 'Tsu', holes: holes('●●●●○'), description: 'Hole 1 open' },
  { token: 'レ', romaji: 'Re', holes: holes('●●●○○'), description: 'Holes 1 and 2 open' },
  { token: 'チ', romaji: 'Chi', holes: holes('●●○○○'), description: 'Holes 1 to 3 open' }
];

export const SHAKUHACHI_CARDS: Record<ShakuhachiSchool, ShakuhachiCard[]> = {
  kinko: [
    ...SHARED_CARDS,
    { token: 'ウ', romaji: 'U', holes: holes('●●○●●'), description: 'Only hole 3 open, for a darker tone' },
    { token: 'リ', romaji: 'Ri', register: 'otsu', holes: holes('●○○○○'), description: 'Only the thumb hole closed; the upper octave uses ヒ' },
    { token: 'ヒ', romaji: 'Hi', register: 'kan', holes: holes('●○○●●'), description: 'Holes 3 and 4 open' },
    { token: '五ヒ', romaji: 'Go-no-hi', holes: holes('○○○●●'), description: 'ヒ with the thumb hole open; also written イ' },
    { token: '四ハ', romaji: 'Shi-no-ha', register: 'kan', holes: holes('●●○○○'), description: 'The top of the upper register' }
  ],
  tozan: [
    ...SHARED_CARDS,
    { token: 'ウ', romaji: 'U', holes: holes('●●○●○'), description: 'Holes 1 and 3 open' },
    { token: 'ハ', romaji: 'Ha', holes: holes('●○○●●'), description: 'Holes 3 and 4 open' },
    { token: 'ヒ', romaji: 'Hi', holes: holes('○○○●●'), description: 'ハ with the thumb hole open' },
    { token: 'イ', romaji: 'I', register: 'kan', holes: holes('●●○●●'), description: 'Only hole 3 open; sounds like チ' },
    { token: 'ピ', romaji: 'Pi', register: 'kan', holes: holes('◐●●●●'), description: 'Thumb hole half open' },
    { token: 'タ', romaji: 'Ta', register: 'kan', holes: holes('◐●●○○'), description: 'レ with the thumb hole half open' },
    { token: '四', romaji: 'Shi', register: 'kan', holes: holes('◐●○○○'), description: 'チ with the thumb hole half open' }
  ]
};

/** The note a fingering sounds on a flute, such as "Ab4". Undefined if the school has no such sign. */
export function shakuhachiSound(token: string, flute: string | undefined, school: ShakuhachiSchool): string | undefined {
  const { blocks } = parse(`I:instrument shakuhachi\nI:flute ${flute ?? ''}\nI:school ${school}\nK:C\nx\nq: ${token}`);
  const [line] = blocks;
  const note = line?.kind === 'music' ? line.measures[0]?.items[0] : undefined;
  const pitch = note?.kind === 'note' && note.shakuhachi?.name ? note.pitches[0] : undefined;
  return pitch && `${'CDEFGAB'[pitch.degree - 1]}${pitch.accidental?.replace('=', '') ?? ''}${4 + pitch.octave}`;
}

/**
 * Computes concert MIDI pitch from a ShakuhachiNoteData AST and tube length.
 */
export function computeShakuhachiMidi(
  data: ShakuhachiNoteData,
  fluteKey?: string,
  transposeSemitones: number = 0
): number | null {
  if (!data.fingering) return null;
  const lengthInfo = getShakuhachiLengthInfo(fluteKey);
  const meta = SHAKUHACHI_FINGERING_TABLE[data.fingering];
  if (!meta) return null;

  let semitone = meta.baseSemitone;
  const reg = data.register;
  // Handle register octave lift carefully for notes whose baseSemitone already sits at 12+
  if (data.fingering === 'hi') {
    if (reg === 'daikan') semitone = 24;
    else if (reg === 'otsu') semitone = 12;
    else semitone = 12; // Kan / Otsu upper D5
  } else if (data.fingering === 'pi') {
    semitone = reg === 'kan' ? 12 : 24;
  } else if (data.fingering === 'ta') {
    semitone = 27;
  } else {
    if (reg === 'kan') semitone += 12;
    else if (reg === 'daikan') semitone += 24;
  }

  if (data.meriKari) {
    semitone += SHAKUHACHI_MERIKARI_LABELS[data.meriKari].semitoneDelta;
  }

  return Math.max(36, Math.min(96, lengthInfo.roMidi + semitone + transposeSemitones));
}

/**
 * Converts a concert MIDI note into a Jianpu pitch (degree, octave, accidental) relative to `keyName`.
 * Used so pure-Shakuhachi Honkyoku scores (`{ロ} {ツ} {レ}`) also display accurate Jianpu digits in Dual mode!
 */
export function midiToJianpuPitch(
  midi: number,
  keyName: string
): { degree: number; octave: number; accidental: AccidentalType } {
  const keyInfo = getErhuKeyInfo(keyName);
  const diff = midi - keyInfo.tonicMidi;
  const octave = Math.max(-2, Math.min(2, Math.floor(diff / 12)));
  const pc = ((diff % 12) + 12) % 12;

  const PC_TO_JIANPU: Record<number, { degree: number; accidental: AccidentalType }> = {
    0: { degree: 1, accidental: null },
    1: { degree: 1, accidental: '#' },
    2: { degree: 2, accidental: null },
    3: { degree: 3, accidental: 'b' },
    4: { degree: 3, accidental: null },
    5: { degree: 4, accidental: null },
    6: { degree: 4, accidental: '#' },
    7: { degree: 5, accidental: null },
    8: { degree: 5, accidental: '#' },
    9: { degree: 6, accidental: null },
    10: { degree: 7, accidental: 'b' },
    11: { degree: 7, accidental: null }
  };

  const entry = PC_TO_JIANPU[pc] || { degree: 1, accidental: null };
  return { degree: entry.degree, octave, accidental: entry.accidental };
}

// ---------- Parser Tables ----------
