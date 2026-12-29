/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Guqin Jianzipu (古琴减字谱) parser, builder, human-readable formatter,
 * and acoustic string/hui pitch physics engine.
 */

import {
  GuqinJianzi,
  GuqinLeftAction,
  GuqinLeftFinger,
  GuqinRightStroke,
  GuqinSoundType
} from './types.ts';

export const GUQIN_STRING_CHINESE: Record<number, string> = {
  1: '一',
  2: '二',
  3: '三',
  4: '四',
  5: '五',
  6: '六',
  7: '七'
};

export const GUQIN_FINGER_LABEL: Record<GuqinLeftFinger, { full: string; radical: string }> = {
  da: { full: '大指', radical: '大' },
  shi: { full: '食指', radical: '亻' },
  zhong: { full: '中指', radical: '中' },
  ming: { full: '名指', radical: '夕' },
  gui: { full: '跪指', radical: '跪' }
};

export const GUQIN_STROKE_LABEL: Record<GuqinRightStroke, { zh: string; en: string }> = {
  gou: { zh: '勾', en: 'Gou (middle inward)' },
  ti: { zh: '剔', en: 'Ti (middle outward)' },
  mo: { zh: '抹', en: 'Mo (index inward)' },
  tiao: { zh: '挑', en: 'Tiao (index outward)' },
  da: { zh: '打', en: 'Da (ring inward)' },
  zhai: { zh: '摘', en: 'Zhai (ring outward)' },
  pi: { zh: '劈', en: 'Pi (thumb inward)' },
  tuo: { zh: '托', en: 'Tuo (thumb outward)' },
  li: { zh: '历', en: 'Li (consecutive index outward)' },
  cuo: { zh: '撮', en: 'Cuo (simultaneous pinch)' },
  fancuo: { zh: '反撮', en: 'Fan Cuo (reverse pinch)' },
  lun: { zh: '轮', en: 'Lun (three-finger roll)' },
  gun: { zh: '滚', en: 'Gun (downward sweep)' },
  fu: { zh: '拂', en: 'Fu (upward sweep)' },
  suo: { zh: '锁', en: 'Suo (rapid repeated strokes)' },
  bo: { zh: '拨', en: 'Bo (two-finger strum inward)' },
  ruyi: { zh: '如一', en: 'Ruyi (sounding as one)' }
};

export const GUQIN_ACTION_LABEL: Record<GuqinLeftAction, { zh: string; en: string }> = {
  shang: { zh: '上', en: 'Slide up (上)' },
  xia: { zh: '下', en: 'Slide down (下)' },
  chuo: { zh: '绰', en: 'Slide in from below (绰)' },
  zhu: { zh: '注', en: 'Slide in from above (注)' },
  yin: { zh: '吟', en: 'Gentle vibrato (吟)' },
  nao: { zh: '猱', en: 'Wide slow vibrato (猱)' },
  zhuang: { zh: '撞', en: 'Quick pitch bump (撞)' },
  qiaqi: { zh: '掐起', en: 'Left-hand pull-off (掐起)' },
  jinfu: { zh: '进复', en: 'Advance & return (进复)' },
  tuifu: { zh: '退复', en: 'Retreat & return (退复)' },
  yan: { zh: '罨', en: 'Left-hand hammer-on (罨)' },
  daiqi: { zh: '带起', en: 'Pull-off open string (带起)' },
  fanqi: { zh: '泛起', en: 'Harmonics begin (泛起)' },
  fanzhi: { zh: '泛止', en: 'Harmonics end (泛止)' }
};

const NUM_TO_HUI_ZH: Record<string, string> = {
  '1': '一', '2': '二', '3': '三', '4': '四', '5': '五',
  '6': '六', '7': '七', '8': '八', '9': '九', '10': '十',
  '11': '十一', '12': '十二', '13': '十三',
  '外': '外', '徽外': '外'
};

/**
 * Formats a hui string (e.g. "7", "10", "7.6", "外") into authentic Chinese numerals (e.g. "七", "十", "七六", "外").
 */
export function formatHuiChinese(hui?: string): { main: string; frac?: string } | null {
  if (!hui) return null;
  const cleaned = hui.trim();
  if (!cleaned) return null;
  if (cleaned === '外' || cleaned === '徽外' || cleaned.toLowerCase() === 'wai') {
    return { main: '外' };
  }
  const dotMatch = cleaned.match(/^(\d{1,2})\.(\d)$/);
  if (dotMatch) {
    return {
      main: NUM_TO_HUI_ZH[dotMatch[1]] || dotMatch[1],
      frac: NUM_TO_HUI_ZH[dotMatch[2]] || dotMatch[2]
    };
  }
  if (NUM_TO_HUI_ZH[cleaned]) {
    return { main: NUM_TO_HUI_ZH[cleaned] };
  }
  return { main: cleaned };
}

/**
 * Human-readable Chinese + English tooltip description for a composed Jianzipu character.
 */
export function describeGuqinJianzi(jz: GuqinJianzi): string {
  const parts: string[] = [];
  if (jz.soundType === 'san') parts.push('散音 (Open)');
  else if (jz.soundType === 'fan') parts.push('泛音 (Harmonic)');
  else if (jz.soundType === 'an') parts.push('按音 (Stopped)');

  if (jz.leftFinger) parts.push(GUQIN_FINGER_LABEL[jz.leftFinger].full);
  if (jz.hui) {
    const h = formatHuiChinese(jz.hui);
    if (h) parts.push(`${h.main}${h.frac || ''}徽`);
  }
  if (jz.rightStroke) {
    const st = GUQIN_STROKE_LABEL[jz.rightStroke];
    parts.push(`${st.zh} (${st.en.split(' ')[0]})`);
  }
  if (jz.stringNum) {
    const s1 = GUQIN_STRING_CHINESE[jz.stringNum] || String(jz.stringNum);
    if (jz.secondStringNum) {
      const s2 = GUQIN_STRING_CHINESE[jz.secondStringNum] || String(jz.secondStringNum);
      parts.push(`${s1}·${s2}弦`);
    } else {
      parts.push(`${s1}弦`);
    }
  }
  if (jz.actions && jz.actions.length > 0) {
    const acts = jz.actions.map(a => GUQIN_ACTION_LABEL[a].zh).join('·');
    const target = jz.targetHui ? `${formatHuiChinese(jz.targetHui)?.main || ''}${formatHuiChinese(jz.targetHui)?.frac || ''}徽` : '';
    parts.push(target ? `${acts}${target}` : acts);
  }
  return parts.join(' · ') || '减字谱';
}

/**
 * Composes a compact Chinese Jianzipu text token from builder fields (e.g. "名九勾六").
 */
export function composeGuqinTokenText(params: {
  soundType: GuqinSoundType;
  leftFinger?: GuqinLeftFinger;
  hui?: string;
  rightStroke: GuqinRightStroke;
  stringNum: number;
  secondStringNum?: number;
  /** How the second string of a 撮 is held; open if left out. */
  second?: { leftFinger: GuqinLeftFinger; hui: string };
}): string {
  let prefix = '';
  if (params.soundType === 'san') {
    prefix = '散';
  } else if (params.soundType === 'fan') {
    const h = formatHuiChinese(params.hui || '7');
    prefix = `泛${h ? `${h.main}${h.frac || ''}` : '七'}`;
  } else {
    const fingerZh = params.leftFinger === 'da' ? '大'
      : params.leftFinger === 'shi' ? '食'
        : params.leftFinger === 'zhong' ? '中'
          : params.leftFinger === 'gui' ? '跪'
            : '名';
    const h = formatHuiChinese(params.hui || '9');
    prefix = `${fingerZh}${h ? `${h.main}${h.frac || ''}` : '九'}`;
  }
  const strokeZh = GUQIN_STROKE_LABEL[params.rightStroke].zh;
  const s1 = GUQIN_STRING_CHINESE[params.stringNum] || '一';
  const s2 = (params.rightStroke === 'cuo' || params.rightStroke === 'fancuo') && params.secondStringNum
    ? (GUQIN_STRING_CHINESE[params.secondStringNum] || '')
    : '';
  // An open and a stopped string sound together: say which is which.
  if (s2 && params.soundType === 'an') {
    const h = params.second && formatHuiChinese(params.second.hui);
    const held = params.second ? `${GUQIN_FINGER_LABEL[params.second.leftFinger].full[0]}${h ? `${h.main}${h.frac || ''}` : ''}` : '';
    return `${strokeZh}${prefix}${s1}｜${held}${s2}`;
  }
  return `${prefix}${strokeZh}${s1}${s2}`;
}

export interface JzpFontEncoding {
  /** Pre-attack boundary glyphs (e.g. :fanqi+ for 泛起) */
  preWords: string[];
  /** Main composite Jianzipu character (e.g. 0k1+, s9/k6+, fy7u5+, C03|s10,6+) */
  coreWord: string | null;
  /** Post-attack action & closing glyphs (e.g. :yin+, :shang76+, :fanzhi+) */
  postWords: string[];
}

const FINGER_TO_JZP: Record<GuqinLeftFinger, string> = {
  da: 'v',
  shi: 'f',
  zhong: 'd',
  ming: 's',
  gui: 'x'
};

const STANDARD_STROKE_TO_JZP: Partial<Record<GuqinRightStroke, string>> = {
  gou: 'k',
  ti: 'i',
  mo: 'j',
  tiao: 'u',
  da: 'l',
  zhai: 'o',
  pi: 'n',
  tuo: 'h',
  li: 'U',
  lun: 'lun'
};

const CHORD_STROKE_TO_JZP: Partial<Record<GuqinRightStroke, string>> = {
  cuo: 'C',
  fancuo: 'FC',
  bo: 'B'
};

const VERTICAL_STROKE_TO_JZP: Partial<Record<GuqinRightStroke, string>> = {
  gun: 'gun',
  fu: 'fu',
  suo: 'suo',
  ruyi: 'ru1'
};

/** Encodes a hui value for JianZiPu.ttf standard/chord `area_hui` (supports 1..13, 1.1..13.9, wai). */
function encodeJzpStandardHui(hui?: string): string {
  if (!hui) return '';
  const cleaned = hui.trim();
  if (!cleaned) return '';
  if (cleaned === '外' || cleaned === '徽外' || cleaned.toLowerCase() === 'wai') {
    return 'wai';
  }
  const dotMatch = cleaned.match(/^(\d{1,2})\.(\d)$/);
  if (dotMatch) {
    const whole = Math.max(1, Math.min(13, parseInt(dotMatch[1], 10)));
    const frac = Math.max(1, Math.min(9, parseInt(dotMatch[2], 10)));
    return `${whole}.${frac}`;
  }
  const wholeNum = parseInt(cleaned, 10);
  if (!isNaN(wholeNum)) {
    return String(Math.max(1, Math.min(13, wholeNum)));
  }
  return '';
}

/**
 * Encodes a hui value for JianZiPu.ttf vertical `area_char` (used in :shang / :xia),
 * which uses individual md_1..md_13, md_wai, and md_ban glyphs rather than decimal md_H.D.
 */
function encodeJzpVerticalHui(hui?: string): string {
  if (!hui) return '';
  const cleaned = hui.trim();
  if (!cleaned) return '';
  if (cleaned === '外' || cleaned === '徽外' || cleaned.toLowerCase() === 'wai') {
    return 'wai';
  }
  const dotMatch = cleaned.match(/^(\d{1,2})\.(\d)$/);
  if (dotMatch) {
    const whole = Math.max(1, Math.min(13, parseInt(dotMatch[1], 10)));
    const frac = parseInt(dotMatch[2], 10);
    if (frac === 5) return `${whole}ban`;
    // Disambiguate "1" followed by 0/1/2/3 from 10/11/12/13 using JianZiPu.ttf comma rule
    if (whole === 1 && frac >= 0 && frac <= 3) return `1,${frac}`;
    return `${whole}${frac}`;
  }
  const wholeNum = parseInt(cleaned, 10);
  if (!isNaN(wholeNum)) {
    return String(Math.max(1, Math.min(13, wholeNum)));
  }
  return '';
}

/**
 * Encodes a GuqinJianzi AST into verified OpenType input strings for JianZiPu.ttf
 * (by Nancy Yi Liang / Nellodee LLC, SIL Open Font License 1.1).
 * Each returned word ends with `+` (advance) so it takes its exact 1em width in HTML.
 */
export function encodeGuqinJianziToJzpFont(jz: GuqinJianzi): JzpFontEncoding {
  const actions = jz.actions || [];
  const preWords: string[] = [];
  const postWords: string[] = [];

  if (actions.includes('fanqi')) {
    preWords.push(':fanqi+');
  }

  const approach = actions.includes('chuo')
    ? '/'
    : actions.includes('zhu')
      ? '\\'
      : '';

  const s1 = jz.stringNum ? String(jz.stringNum) : '';
  const s2 = jz.secondStringNum ? String(jz.secondStringNum) : '';
  const fyPrefix = jz.soundType === 'fan' ? 'fy' : '';
  const leftKey = jz.soundType !== 'san' && jz.leftFinger ? FINGER_TO_JZP[jz.leftFinger] : '';
  const huiKey = jz.soundType === 'san' ? '0' : encodeJzpStandardHui(jz.hui);

  // If the note has no explicit right-hand stroke but has `qiaqi` (掐起), fold `c` (lg_qiaqi) into the core glyph
  let consumedQiaqiInCore = false;
  let coreWord: string | null = null;

  const hasCoreData = Boolean(
    jz.soundType ||
    jz.leftFinger ||
    jz.hui ||
    jz.rightStroke ||
    jz.stringNum
  );

  if (hasCoreData) {
    const chordKey = jz.rightStroke ? CHORD_STROKE_TO_JZP[jz.rightStroke] : undefined;
    const vertStrokeKey = jz.rightStroke ? VERTICAL_STROKE_TO_JZP[jz.rightStroke] : undefined;

    if (chordKey) {
      // Two-string simultaneous pinch / strum chord layout: [fy?] [C|FC|B] [leftHalf] | [rightHalf] +
      const buildStoppedHalf = (str: string) => {
        const sep = huiKey && !approach && str ? ',' : '';
        return `${leftKey}${huiKey}${approach}${sep}${str}`;
      };

      if (s1 && s2) {
        if (jz.soundType === 'san') {
          coreWord = `${chordKey}0${s1}|0${s2}+`;
        } else if (jz.soundType === 'fan') {
          coreWord = `${fyPrefix}${chordKey}${buildStoppedHalf(s1)}|${buildStoppedHalf(s2)}+`;
        } else {
          // Traditional stopped 撮 (e.g. 名十撮三六): lower string open, upper string stopped
          coreWord = `${chordKey}0${s1}|${buildStoppedHalf(s2)}+`;
        }
      } else {
        const half = jz.soundType === 'san' ? `0${s1}` : buildStoppedHalf(s1);
        coreWord = `${fyPrefix}${chordKey}${half}+`;
      }
    } else if (vertStrokeKey) {
      // Vertical-only multi-string sweeps/rolls: 滚, 拂/沸, 锁, 如一
      if (jz.rightStroke === 'ruyi') {
        coreWord = ':ru1+';
      } else {
        const stringsJoined = s1 && s2
          ? (s1 === '1' && parseInt(s2, 10) <= 3 ? `1,${s2}` : `${s1}${s2}`)
          : s1;
        coreWord = `:${vertStrokeKey}${stringsJoined}+`;
      }
    } else {
      // Standard layout: [fy?] [left?] [hui?] [jc?] [zhu?] [right?] [string?] +
      let rightKey = jz.rightStroke ? (STANDARD_STROKE_TO_JZP[jz.rightStroke] || '') : '';
      if (!rightKey && actions.includes('qiaqi')) {
        rightKey = 'c';
        consumedQiaqiInCore = true;
      }
      const needsComma = Boolean(huiKey && !approach && !rightKey && s1 && jz.soundType !== 'san');
      const assembled = `${fyPrefix}${leftKey}${huiKey}${approach}${rightKey}${needsComma ? ',' : ''}${s1}`;
      coreWord = assembled ? `${assembled}+` : null;
    }
  } else if (approach) {
    // Standalone 绰 or 注 marker with no pluck core
    coreWord = `${approach}+`;
  }

  // Post-attack left-hand actions rendered in matching JianZiPu.ttf calligraphy
  for (const act of actions) {
    if (act === 'chuo' || act === 'zhu' || act === 'fanqi' || act === 'fanzhi') continue;
    if (act === 'qiaqi' && consumedQiaqiInCore) continue;

    switch (act) {
      case 'shang': {
        const th = encodeJzpVerticalHui(jz.targetHui);
        postWords.push(th ? `:shang${th}+` : ':shang+');
        break;
      }
      case 'xia': {
        const th = encodeJzpVerticalHui(jz.targetHui);
        postWords.push(th ? `:xia${th}+` : ':xia+');
        break;
      }
      case 'yin':
        postWords.push(':yin+');
        break;
      case 'nao':
        postWords.push(':nao+');
        break;
      case 'zhuang':
        postWords.push(':zhuang+');
        break;
      case 'daiqi':
        postWords.push(':daiqi+');
        break;
      case 'qiaqi':
        postWords.push('c+');
        break;
      case 'jinfu':
        postWords.push(':jinfu4+');
        break;
      case 'tuifu':
        postWords.push(':tuifu4+');
        break;
      case 'yan':
        postWords.push(':V+');
        break;
    }
  }

  if (actions.includes('fanzhi')) {
    postWords.push(':fanzhi+');
  }

  return { preWords, coreWord, postWords };
}

/**
 * Standard Guqin 正调 (Zhengdiao, F Major: 5-6-1-2-3-5-6) open string MIDI pitches
 * pitched in the warm, audible concert baritone-tenor register (C3–D4, MIDI 48–62).
 */
const ZHENGDIAO_OPEN_MIDI: Record<number, number> = {
  1: 48, // C3 (5,)
  2: 50, // D3 (6,)
  3: 53, // F3 (1)
  4: 55, // G3 (2)
  5: 57, // A3 (3)
  6: 60, // C4 (5)
  7: 62  // D4 (6)
};

/** Exact vibrating-length ratio for each of the 13 Hui positions */
const HUI_RATIOS: Record<number, number> = {
  1: 1 / 8,
  2: 1 / 6,
  3: 1 / 5,
  4: 1 / 4,
  5: 1 / 3,
  6: 2 / 5,
  7: 1 / 2,
  8: 3 / 5,
  9: 2 / 3,
  10: 3 / 4,
  11: 4 / 5,
  12: 5 / 6,
  13: 7 / 8
};

/** Exact acoustic overtone semitone boost for Harmonics (泛音) at each Hui */
const HARMONIC_HUI_SEMITONES: Record<number, number> = {
  1: 36, 13: 36,
  2: 31, 12: 31,
  3: 28, 6: 28, 8: 28, 11: 28,
  4: 24, 10: 24,
  5: 19, 9: 19,
  7: 12
};

/**
 * Computes acoustic MIDI pitch(es) directly from a GuqinJianzi specification using 正调 physics.
 * Used as fallback when a pure-Jianzipu score omits explicit Jianpu digits or for verifying pitches.
 */
export function computeGuqinMidiFromJianzi(jz: GuqinJianzi, transposeSemitones: number = 0): number[] {
  if (!jz.stringNum || !ZHENGDIAO_OPEN_MIDI[jz.stringNum]) return [];

  const calcString = (strNum: number, applyLeftHand: boolean): number => {
    const open = ZHENGDIAO_OPEN_MIDI[strNum] + transposeSemitones;
    if (!applyLeftHand || jz.soundType === 'san' || !jz.hui) {
      return open;
    }
    const huiFloat = jz.hui === '外' ? 13.5 : parseFloat(jz.hui);
    if (isNaN(huiFloat)) return open;

    if (jz.soundType === 'fan') {
      const nearestHui = Math.max(1, Math.min(13, Math.round(huiFloat)));
      return open + (HARMONIC_HUI_SEMITONES[nearestHui] || 12);
    }

    // Stopped string (按音): interpolate vibrating length ratio between integer hui
    const lo = Math.max(1, Math.min(13, Math.floor(huiFloat)));
    const hi = Math.max(1, Math.min(13, Math.ceil(huiFloat)));
    const frac = huiFloat - lo;
    const rLo = HUI_RATIOS[lo] || 0.5;
    const rHi = huiFloat > 13 ? 0.92 : (HUI_RATIOS[hi] || rLo);
    const ratio = rLo + (rHi - rLo) * frac;
    const semitones = Math.round(-12 * Math.log2(Math.max(0.08, ratio)));
    return open + semitones;
  };

  if (jz.secondStringNum && ZHENGDIAO_OPEN_MIDI[jz.secondStringNum]) {
    // In 撮 (cuo), typically lower string is open or both stopped; apply left-hand to higher string if 按/泛
    const p1 = calcString(jz.stringNum, jz.soundType === 'fan');
    const p2 = calcString(jz.secondStringNum, jz.soundType !== 'san');
    return [p1, p2].sort((a, b) => a - b);
  }

  return [calcString(jz.stringNum, true)];
}
