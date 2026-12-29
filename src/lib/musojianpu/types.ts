/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Score, Voice } from 'musojianpu';

export type InstrumentType = 'erhu' | 'pipa' | 'guzheng' | 'dizi' | 'xiao' | 'guqin' | 'shakuhachi';

export type GuqinDisplayMode = 'dual' | 'pure-horizontal' | 'pure-vertical';

export type ShakuhachiSchool = 'kinko' | 'tozan';

export type ShakuhachiDisplayMode = 'dual' | 'kinko-vertical' | 'tozan-vertical';

export type ShakuhachiPitchName =
  | 'ro' | 'tsu' | 're' | 'chi' | 'ri' | 'ha' | 'hi' | 'u' | 'i' | 'ru' | 'pi' | 'ta';

export type ShakuhachiRegister = 'otsu' | 'kan' | 'daikan';

export type ShakuhachiBendType =
  | 'nayashi'    // 萎し (start flat in meri and bloom smoothly up into pitch)
  | 'suri-up'    // 擦り上げ (smooth upward finger/embouchure glide)
  | 'suri-down'  // 擦り下げ (smooth downward glide)
  | 'merikomi'   // メリ込み (dip smoothly down into meri at tail of tone)
  | 'sori'       // 反り (pitch scoop upward then drop)
  | 'otoshi';    // 落とし (Jin Nyodo sharp downward drop-off)

export type ShakuhachiTechnique =
  | 'atari'      // 当り (crisp finger articulation / accent)
  | 'uchi'       // 打ち (quick finger tap on hole)
  | 'oshi'       // 押し (finger press/pop from above)
  | 'yuri'       // ユリ (head vibrato)
  | 'yokoyuri'   // 横ユリ (horizontal head vibrato)
  | 'tateyuri'   // 縦ユリ (vertical head vibrato / meri-kari wave)
  | 'mawashi'    // 回しユリ (circular head vibrato)
  | 'korokoro'   // コロコロ (finger warble on holes 1 & 2)
  | 'karakara'   // カラカラ (finger rattle on hole 1)
  | 'komi'       // コミ吹き (pulsating abdominal breath push)
  | 'muraiki'    // ムラ息 (explosive breathy wind-rush tone)
  | 'tamane'     // 玉音 (flutter-tongue / throat roll)
  | 'kiri'       // 切り (crisp breath cutoff)
  | 'breath'     // 息継ぎ / ∨ (breath intake)
  | 'ma'         // 間 / 〇 (contemplative silence / resonant pause)
  | 'suri';      // スリ (legato slide connector)

export type GuqinSoundType = 'san' | 'an' | 'fan';

export type GuqinLeftFinger = 'da' | 'shi' | 'zhong' | 'ming' | 'gui';

export type GuqinRightStroke =
  | 'gou' | 'ti' | 'mo' | 'tiao' | 'da' | 'zhai' | 'pi' | 'tuo'
  | 'li' | 'cuo' | 'fancuo' | 'lun' | 'gun' | 'fu' | 'suo' | 'bo' | 'ruyi';

export type GuqinLeftAction =
  | 'shang' | 'xia' | 'chuo' | 'zhu' | 'yin' | 'nao'
  | 'zhuang' | 'qiaqi' | 'jinfu' | 'tuifu' | 'yan' | 'daiqi'
  | 'fanqi' | 'fanzhi';

export interface GuqinJianzi {
  /** Sound production mode: 散 (open), 按 (stopped), 泛 (harmonic) */
  soundType?: GuqinSoundType;
  /** Left-hand stopping/touching finger: 大/食/中/名/跪 */
  leftFinger?: GuqinLeftFinger;
  /** Hui position (e.g. "7", "9", "10", "7.6", "外") */
  hui?: string;
  /** Target hui for slides (e.g. 上七六) */
  targetHui?: string;
  /** Right-hand plucking technique */
  rightStroke?: GuqinRightStroke;
  /** Primary string 1–7 */
  stringNum?: number;
  /** Secondary string 1–7 for 撮/反撮/历/滚/拂 */
  secondStringNum?: number;
  /** Left-hand actions & expressive ornaments */
  actions?: GuqinLeftAction[];
}

export type AccidentalType = '#' | 'b' | '=' | null;

   // 拨弦 +

 // 内/外弦 (Erhu) | 一/二/三/四弦 (Pipa)

 // 下换把 ↓

      // 波音 (Mordent)

export interface MusoJianpuHeader {
  title: string;
  subtitle?: string;
  composer?: string;
  arranger?: string;
  instrument?: InstrumentType;
  key: string;        // e.g. "D", "G", "F", "C", "Bb", "A", "Eb"
  strings?: string;   // e.g. "1-5", "5-2", "6-3", "A-d-e-a"
  fluteKey?: string;  // e.g. "曲笛 C调", "梆笛 G调", "G调洞箫", "1.8尺 (D)"
  fingering?: string; // e.g. "筒音作5", "筒音作2", "筒音作1"
  school?: ShakuhachiSchool; // e.g. "kinko" | "tozan"
  rhythmMode?: 'metrical' | 'free'; // "free" for traditional honkyoku (散拍 / 無拍子)
  time: string;       // e.g. "4/4", "2/4", "3/4", "6/8", "free"
  tempo: number;      // BPM, e.g. 72
  expression?: string; // e.g. "如歌地 Adagio"
  columns?: number;   // optional measures per row hint
}

export interface MusoJianpuDocument {
  header: MusoJianpuHeader;
  totalMeasures: number;
  totalNotes: number;
  score: Score;
  /** Set if there are several. */
  voices?: Voice[];
}

export interface ErhuKeyInfo {
  key: string;          // e.g. "D"
  label: string;        // e.g. "1=D"
  strings: string;      // e.g. "1-5"
  stringsLabel: string; // e.g. "1-5弦 (D-A)"
  tonicMidi: number;    // MIDI note for 1 in middle octave (relative to D4=62, A4=69 Erhu range)
  description: string;
}
