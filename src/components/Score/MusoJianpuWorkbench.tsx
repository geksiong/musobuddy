/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CodeMirror, { ReactCodeMirrorRef, keymap } from '@uiw/react-codemirror';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import {
  Play,
  Volume2,
  VolumeX,
  Square,
  Printer,
  BookOpen,
  Columns2,
  Rows2,
  Eye,
  Wand2,
  SlidersHorizontal,
  ChevronDown,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  Gauge,
  Music,
  Piano,
  Sun,
  Moon
} from 'lucide-react';
import { parseMusoJianpuScore } from '../../lib/musojianpu/parser.ts';
import { jianpu, musoJianpu } from '../../lib/musojianpu/language.ts';
import {
  macroAdjustUnderlines,
  macroInsertGraceNote,
  macroInsertSnippet,
  macroSetFingering,
  macroSetInstrument,
  macroSetKey,
  macroSetRhythmMode,
  macroSetShakuhachiLength,
  macroSetShakuhachiSchool,
  macroSetTempo,
  macroShiftOctave,
  macroShiftScaleDegrees,
  macroTidyFormatting,
  macroToggleAccidental,
  macroToggleDot,
  macroToggleMarking,
  macroToggleSlur,
  macroWrapChord,
  macroWrapHairpin,
  macroWrapTriplet,
  TextEditResult
} from '../../lib/musojianpu/macros.ts';
import { ERHU_KEYS, getErhuKeyInfo } from '../../lib/musojianpu/erhuKeys.ts';
import { MUSOJIANPU_TEMPLATES } from '../../lib/musojianpu/samples.ts';
import { MusoJianpuPlayer } from '../../lib/musojianpu/audioEngine.ts';
import {
  GuqinDisplayMode,
  GuqinLeftFinger,
  GuqinRightStroke,
  GuqinSoundType,
  InstrumentType,
  MusoJianpuNote,
  ShakuhachiDisplayMode,
  ShakuhachiMeriKari,
  ShakuhachiPitchName,
  ShakuhachiRegister,
  ShakuhachiSchool
} from '../../lib/musojianpu/types.ts';
import { composeGuqinTokenText, GUQIN_STRING_CHINESE, shortenPinch } from '../../lib/musojianpu/guqin.ts';
import {
  composeShakuhachiTokenText,
  SHAKUHACHI_CARDS,
  shakuhachiSound,
  getShakuhachiLengthInfo,
  SHAKUHACHI_LENGTHS
} from '../../lib/musojianpu/shakuhachi.ts';
import { JianpuGuide } from './JianpuGuide.tsx';
import { JianpuSheet, RENDER_PRINT_PAGES } from './JianpuSheet.tsx';
import { MusoJianpuRenderer } from './MusoJianpuRenderer.tsx';
import { GuqinJianziReferenceModal } from './GuqinJianziReferenceModal.tsx';
import { ShakuhachiReferenceModal } from './ShakuhachiReferenceModal.tsx';
import { NoteEntryPanel } from './NoteEntryPanel.tsx';
import {
  deleteLastScoreToken,
  getRootOption,
  insertScoreToken
} from '../../lib/noteEntryEngine.ts';
import { cn } from '../../lib/utils.ts';
import { useTheme } from '../../contexts/ThemeContext.tsx';

const JIANZI_HUI_OPTIONS = [
  { v: '5', l: '五徽' },
  { v: '6.2', l: '六二' },
  { v: '7', l: '七徽' },
  { v: '7.6', l: '七六' },
  { v: '7.9', l: '七九' },
  { v: '8', l: '八徽' },
  { v: '9', l: '九徽' },
  { v: '10', l: '十徽' },
  { v: '10.8', l: '十八' },
  { v: '11', l: '十一' },
  { v: '12', l: '十二' },
  { v: '13', l: '十三' },
  { v: '外', l: '徽外' }
];

type MacroTab = 'bowing' | 'pipa' | 'guzheng' | 'guqin' | 'dizi' | 'shakuhachi' | 'fingering' | 'ornaments' | 'rhythm' | 'structure';

export interface MusoJianpuWorkbenchProps {
  content: string;
  zoom: number;
  showEditor: boolean;
  layout: 'split' | 'stacked' | 'sheet';
  fingeringStyle: 'chinese' | 'arabic';
  paperTheme: 'paper' | 'adaptive';
  onChangeContent: (nextContent: string) => void;
  onChangeTitle?: (nextTitle: string) => void;
  onLoadTemplate?: (nextContent: string, nextTitle: string) => void;
  onLayoutChange: (layout: 'split' | 'stacked' | 'sheet') => void;
  onFingeringStyleChange: (style: 'chinese' | 'arabic') => void;
  onPaperThemeChange: (theme: 'paper' | 'adaptive') => void;
}

export function MusoJianpuWorkbench({
  content,
  zoom,
  showEditor,
  layout,
  fingeringStyle,
  paperTheme,
  onChangeContent,
  onChangeTitle,
  onLoadTemplate,
  onLayoutChange,
  onFingeringStyleChange,
  onPaperThemeChange
}: MusoJianpuWorkbenchProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const editorRef = useRef<ReactCodeMirrorRef>(null);
  const playerRef = useRef<MusoJianpuPlayer | null>(null);
  const sheetPaneRef = useRef<HTMLDivElement>(null);

  const [activeMacroTab, setActiveMacroTab] = useState<MacroTab>('bowing');
  const [guqinDisplayMode, setGuqinDisplayMode] = useState<GuqinDisplayMode>('dual');
  const [shakuhachiDisplayMode, setShakuhachiDisplayMode] = useState<ShakuhachiDisplayMode>('dual');
  const [shakuhachiSchool, setShakuhachiSchool] = useState<ShakuhachiSchool>('kinko');
  const [showMarkings, setShowMarkings] = useState(true);
  const [showLyrics, setShowLyrics] = useState(true);
  const [highlightMarkings, setHighlightMarkings] = useState(true);
  const [showGuide, setShowGuide] = useState(false);
  const [isJianziRefOpen, setIsJianziRefOpen] = useState(false);
  const [isShakuhachiRefOpen, setIsShakuhachiRefOpen] = useState(false);

  // Inline Guqin Jianzi Builder state
  const [jzMode, setJzMode] = useState<'san' | 'fan' | GuqinLeftFinger>('ming');
  const [jzHui, setJzHui] = useState<string>('9');
  const [jzStroke, setJzStroke] = useState<GuqinRightStroke>('gou');
  const [jzString1, setJzString1] = useState<number>(6);
  const [jzString2, setJzString2] = useState<number>(1);
  const [jzFinger2, setJzFinger2] = useState<'san' | GuqinLeftFinger>('san');
  const [jzHui2, setJzHui2] = useState<string>('9');

  // Inline Shakuhachi Note Builder state
  const [shReg, setShReg] = useState<ShakuhachiRegister>('otsu');
  const [shPitch, setShPitch] = useState<ShakuhachiPitchName>('ro');
  const [shMeriKari, setShMeriKari] = useState<ShakuhachiMeriKari | ''>('');
  // The same for the ABC-like notation, where the signs depend on the school
  const [shSign, setShSign] = useState('ロ');
  const [shMark, setShMark] = useState('');

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeNoteIds, setActiveNoteIds] = useState<string[]>([]);
  const [playbackTempoScale, setPlaybackTempoScale] = useState(1.0);
  const [mutedVoices, setMutedVoices] = useState<string[]>([]);

  // Cursor / selection sync state
  const [cursorOffset, setCursorOffset] = useState<number | null>(null);
  const [isNoteEntryOpen, setIsNoteEntryOpen] = useState<boolean>(false);
  const latestContentRef = useRef<string>(content);
  const latestCursorRef = useRef<number | null>(null);
  latestContentRef.current = content;

  // Ctrl+J Tempo Macro Dialog state
  const [isTempoModalOpen, setIsTempoModalOpen] = useState(false);
  const [tempoInputBpm, setTempoInputBpm] = useState('80');
  const [tempoInputExpr, setTempoInputExpr] = useState('');

  // Status notice toast (e.g. print fallback notice)
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Template selector menu
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const [templateMenuAlign, setTemplateMenuAlign] = useState<'left' | 'right'>('left');
  const [templateMenuHeight, setTemplateMenuHeight] = useState(480);
  const templateMenuRef = useRef<HTMLDivElement>(null);

  // Parse the MusoJianpu text score into AST
  const parsedDoc = useMemo(() => parseMusoJianpuScore(content), [content]);
  // Set for the ABC-like notation; scores saved in the original one are still supported.
  const score = parsedDoc.score;
  const isModern = Boolean(score);
  const keyInfo = useMemo(() => getErhuKeyInfo(parsedDoc.header.key), [parsedDoc.header.key]);
  const activeInstrument: InstrumentType = parsedDoc.header.instrument || 'erhu';
  const isWindInstrument = activeInstrument === 'dizi' || activeInstrument === 'xiao';
  const hasJianziInDoc = useMemo(
    () =>
      parsedDoc.lines.some(
        l => l.kind === 'music' && l.measures.some(m => m.groups.some(g => g.notes.some(n => Boolean(n.markings.jianzi))))
      ),
    [parsedDoc]
  );
  const hasShakuhachiInDoc = useMemo(
    () =>
      parsedDoc.lines.some(
        l => l.kind === 'music' && l.measures.some(m => m.groups.some(g => g.notes.some(n => Boolean(n.markings.shakuhachi))))
      ),
    [parsedDoc]
  );
  const showGuqinViews = activeInstrument === 'guqin' || hasJianziInDoc;
  const showShakuhachiViews = activeInstrument === 'shakuhachi' || hasShakuhachiInDoc;
  const isFreeRhythm =
    parsedDoc.header.rhythmMode === 'free' ||
    /^(?:free|散拍|散板|無拍子|无拍子|自由|honkyoku)$/i.test((parsedDoc.header.time || '').trim());
  const activeShakuhachiLength = useMemo(
    () => getShakuhachiLengthInfo(parsedDoc.header.fluteKey),
    [parsedDoc.header.fluteKey]
  );

  // Keep local school preference synchronized when @school header changes in source
  useEffect(() => {
    if (parsedDoc.header.school) {
      setShakuhachiSchool(parsedDoc.header.school);
    }
  }, [parsedDoc.header.school]);

  const effectiveShakuhachiSchool: ShakuhachiSchool =
    shakuhachiDisplayMode === 'tozan-vertical'
      ? 'tozan'
      : shakuhachiDisplayMode === 'kinko-vertical'
        ? 'kinko'
        : shakuhachiSchool;

  const builtJianziToken = useMemo(() => {
    const soundType: GuqinSoundType = jzMode === 'san' ? 'san' : jzMode === 'fan' ? 'fan' : 'an';
    const leftFinger: GuqinLeftFinger | undefined =
      soundType === 'an' ? (jzMode as GuqinLeftFinger) : undefined;
    const token = composeGuqinTokenText({
      soundType,
      leftFinger,
      hui: soundType === 'san' ? undefined : jzHui,
      rightStroke: jzStroke,
      stringNum: jzString1,
      secondStringNum: jzStroke === 'cuo' || jzStroke === 'fancuo' ? jzString2 : undefined,
      second: isModern && jzFinger2 !== 'san' ? { leftFinger: jzFinger2, hui: jzHui2 } : undefined
    });
    return isModern ? token : shortenPinch(token);
  }, [isModern, jzMode, jzHui, jzStroke, jzString1, jzString2, jzFinger2, jzHui2]);

  // The vertical views can show the other school's signs, but new notes go into the text in the school it is written in.
  const writtenSchool: ShakuhachiSchool = isModern ? parsedDoc.header.school ?? 'kinko' : effectiveShakuhachiSchool;
  const shakuhachiCards = SHAKUHACHI_CARDS[writtenSchool];
  const shakuhachiCard = shakuhachiCards.find(c => c.token === shSign) ?? shakuhachiCards[0];
  const shMarkHere = shMark === (writtenSchool === 'tozan' ? '中メ' : '半') ? '' : shMark;
  const modernShakuhachiToken = `${{ otsu: '乙', kan: '甲', daikan: '大甲' }[shReg]}${shakuhachiCard.token}${shMarkHere}`;
  const modernShakuhachiSound = useMemo(
    () => shakuhachiSound(modernShakuhachiToken, parsedDoc.header.fluteKey, writtenSchool),
    [modernShakuhachiToken, parsedDoc.header.fluteKey, writtenSchool]
  );

  const legacyShakuhachiToken = useMemo(
    () =>
      composeShakuhachiTokenText({
        fingering: shPitch,
        register: shReg,
        meriKari: shMeriKari,
        school: effectiveShakuhachiSchool
      }),
    [shPitch, shReg, shMeriKari, effectiveShakuhachiSchool]
  );
  const builtShakuhachiToken = isModern ? modernShakuhachiToken : legacyShakuhachiToken;

  const instrumentPlayLabel = parsedDoc.voices
    ? `${parsedDoc.voices.length} Voices`
    : activeInstrument === 'pipa'
      ? 'Pipa'
      : activeInstrument === 'guzheng'
        ? 'Guzheng'
        : activeInstrument === 'guqin'
          ? 'Guqin'
          : activeInstrument === 'shakuhachi'
            ? 'Shakuhachi'
            : activeInstrument === 'dizi'
              ? 'Dizi'
              : activeInstrument === 'xiao'
                ? 'Xiao'
                : 'Erhu';

  // Cleanup player on unmount
  useEffect(() => {
    playerRef.current = new MusoJianpuPlayer();
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, []);

  // The name is part of the key, so that muting does not carry over to a different score.
  const voiceButtons = useMemo(
    () => (parsedDoc.voices ?? []).map((v, i) => ({ key: `${i}:${v.voiceName ?? ''}`, label: v.voiceName || `Voice ${i + 1}` })),
    [parsedDoc]
  );
  useEffect(() => {
    playerRef.current?.setMuted(voiceButtons.flatMap((v, i) => (mutedVoices.includes(v.key) ? [i] : [])));
  }, [voiceButtons, mutedVoices]);

  // Stop playback when score content changes dramatically or unmounts
  useEffect(() => {
    if (isPlaying) {
      playerRef.current?.stop();
      setIsPlaying(false);
      setActiveNoteIds([]);
    }
  }, [content]);

  // Close template popover on click outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (templateMenuRef.current && !templateMenuRef.current.contains(e.target as Node)) {
        setIsTemplateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Apply a CodeMirror text edit macro cleanly while preserving focus & selection
  const runEditorMacro = useCallback(
    (executor: (text: string, from: number, to: number) => TextEditResult | null) => {
      const view = editorRef.current?.view;
      if (!view) {
        // Fallback when editor is hidden: apply at end of content
        const res = executor(content, content.length, content.length);
        if (res) onChangeContent(res.text);
        return;
      }

      const state = view.state;
      const docText = state.doc.toString();
      const { from, to } = state.selection.main;
      const res = executor(docText, from, to);
      if (!res) return;

      view.dispatch({
        changes: { from: 0, to: docText.length, insert: res.text },
        selection: { anchor: res.selectionStart, head: res.selectionEnd },
        scrollIntoView: true
      });
      view.focus();
      onChangeContent(res.text);
      setCursorOffset(res.selectionStart);
      latestCursorRef.current = res.selectionStart;
    },
    [content, onChangeContent]
  );

  // Free-meter note entry insertion & undo for MIDI / Virtual Keyboard / QWERTY shortcuts
  const handleJianpuInsertToken = useCallback(
    (token: string) => {
      const view = editorRef.current?.view;
      if (view) {
        const docText = view.state.doc.toString();
        const cursor = view.state.selection.main.head;
        const res = insertScoreToken(docText, cursor, token, 'jianpu');
        view.dispatch({
          changes: { from: 0, to: docText.length, insert: res.text },
          selection: { anchor: res.nextCursor, head: res.nextCursor },
          scrollIntoView: true
        });
        latestContentRef.current = res.text;
        latestCursorRef.current = res.nextCursor;
        setCursorOffset(res.nextCursor);
        onChangeContent(res.text);
        return;
      }

      const currentText = latestContentRef.current;
      const res = insertScoreToken(currentText, latestCursorRef.current, token, 'jianpu');
      latestContentRef.current = res.text;
      latestCursorRef.current = res.nextCursor;
      setCursorOffset(res.nextCursor);
      onChangeContent(res.text);
    },
    [onChangeContent]
  );

  const handleJianpuDeleteLastToken = useCallback(() => {
    const view = editorRef.current?.view;
    if (view) {
      const docText = view.state.doc.toString();
      const cursor = view.state.selection.main.head;
      const res = deleteLastScoreToken(docText, cursor, 'jianpu');
      if (!res) return;
      view.dispatch({
        changes: { from: 0, to: docText.length, insert: res.text },
        selection: { anchor: res.nextCursor, head: res.nextCursor },
        scrollIntoView: true
      });
      latestContentRef.current = res.text;
      latestCursorRef.current = res.nextCursor;
      setCursorOffset(res.nextCursor);
      onChangeContent(res.text);
      return;
    }

    const currentText = latestContentRef.current;
    const res = deleteLastScoreToken(currentText, latestCursorRef.current, 'jianpu');
    if (!res) return;
    latestContentRef.current = res.text;
    latestCursorRef.current = res.nextCursor;
    setCursorOffset(res.nextCursor);
    onChangeContent(res.text);
  }, [onChangeContent]);

  const handleJianpuApplyKey = useCallback(
    (rootSemitone: number) => {
      const rootOpt = getRootOption(rootSemitone);
      const nextText = macroSetKey(latestContentRef.current, rootOpt.jianpuKey);
      latestContentRef.current = nextText;
      onChangeContent(nextText);
    },
    [onChangeContent]
  );

  const handleJianpuToggleFreeMeter = useCallback(() => {
    const nextText = macroSetRhythmMode(latestContentRef.current, isFreeRhythm ? 'metrical' : 'free');
    latestContentRef.current = nextText;
    onChangeContent(nextText);
  }, [isFreeRhythm, onChangeContent]);

  // Open Ctrl+J Tempo Macro Dialog
  const openTempoMacroDialog = useCallback(() => {
    setTempoInputBpm(String(parsedDoc.header.tempo || 80));
    setTempoInputExpr(parsedDoc.header.expression || '');
    setIsTempoModalOpen(true);
  }, [parsedDoc.header.tempo, parsedDoc.header.expression]);

  const applyTempoMacro = (e: React.FormEvent) => {
    e.preventDefault();
    const bpm = Math.max(24, Math.min(300, parseInt(tempoInputBpm, 10) || 80));
    const next = macroSetTempo(content, bpm, tempoInputExpr);
    onChangeContent(next);
    setIsTempoModalOpen(false);
  };

  // CodeMirror Keymap for MusoJianpu shortcuts
  const musoJianpuKeymap = useMemo(() => {
    const wrapMacro = (fn: (text: string, from: number, to: number) => TextEditResult | null) => {
      return (view: any) => {
        const docText = view.state.doc.toString();
        const { from, to } = view.state.selection.main;
        const res = fn(docText, from, to);
        if (!res) return false;
        view.dispatch({
          changes: { from: 0, to: docText.length, insert: res.text },
          selection: { anchor: res.selectionStart, head: res.selectionEnd },
          scrollIntoView: true
        });
        onChangeContent(res.text);
        return true;
      };
    };

    return keymap.of([
      { key: 'Alt-ArrowUp', run: wrapMacro((t, f, e) => macroShiftOctave(t, f, e, 1)) },
      { key: 'Alt-ArrowDown', run: wrapMacro((t, f, e) => macroShiftOctave(t, f, e, -1)) },
      { key: 'Alt--', run: wrapMacro((t, f, e) => macroAdjustUnderlines(t, f, e, 1)) },
      { key: 'Alt-=', run: wrapMacro((t, f, e) => macroAdjustUnderlines(t, f, e, -1)) },
      { key: 'Alt-.', run: wrapMacro((t, f, e) => macroToggleDot(t, f, e)) },
      { key: 'Alt-s', run: wrapMacro((t, f, e) => macroToggleSlur(t, f, e)) },
      { key: 'Alt-l', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, 'pull')) },
      { key: 'Alt-t', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, 'push')) },
      { key: 'Alt-i', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, 'in')) },
      { key: 'Alt-o', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, 'out')) },
      { key: 'Alt-v', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, 'vib')) },
      { key: 'Alt-u', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, 'su')) },
      { key: 'Alt-d', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, 'sd')) },
      { key: 'Alt-0', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, '0')) },
      { key: 'Alt-1', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, '一')) },
      { key: 'Alt-2', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, '二')) },
      { key: 'Alt-3', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, '三')) },
      { key: 'Alt-4', run: wrapMacro((t, f, e) => macroToggleMarking(t, f, e, '四')) },
      {
        key: 'Mod-j',
        run: () => {
          openTempoMacroDialog();
          return true;
        }
      }
    ]);
  }, [onChangeContent, openTempoMacroDialog]);

  const editorExtensions = useMemo(
    () => [isModern ? jianpu() : musoJianpu(), musoJianpuKeymap],
    [isModern, musoJianpuKeymap]
  );

  // Handle clicking a note on the engraved sheet -> select & focus in CodeMirror!
  const handleNoteClick = useCallback(
    (note: Pick<MusoJianpuNote, 'startOffset' | 'endOffset'>) => {
      setCursorOffset(note.startOffset);
      if (layout === 'sheet') {
        onLayoutChange('split');
      }
      setTimeout(() => {
        const view = editorRef.current?.view;
        if (!view) return;
        const maxLen = view.state.doc.length;
        const start = Math.max(0, Math.min(note.startOffset, maxLen));
        const end = Math.max(start, Math.min(note.endOffset, maxLen));
        view.dispatch({
          selection: { anchor: start, head: end },
          scrollIntoView: true
        });
        view.focus();
      }, 30);
    },
    [layout, onLayoutChange]
  );

  // Expressive Erhu Synth Play / Stop
  const handleTogglePlay = async () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.stop();
      setIsPlaying(false);
      setActiveNoteIds([]);
      return;
    }

    setIsPlaying(true);
    const effectiveTempo = Math.round((parsedDoc.header.tempo || 80) * playbackTempoScale);
    await playerRef.current.play(parsedDoc, {
      tempoOverride: effectiveTempo,
      onNotesActive: setActiveNoteIds,
      onComplete: () => {
        setIsPlaying(false);
        setActiveNoteIds([]);
      }
    });
  };

  // Export a self-contained print-ready HTML sheet (used as fallback when sandboxed iframe blocks window.print())
  const downloadPrintableHtml = useCallback(() => {
    window.dispatchEvent(new Event(RENDER_PRINT_PAGES));
    const sheetEl = sheetPaneRef.current?.querySelector('.musojianpu-print-sheet');
    if (!sheetEl) return;

    const clone = sheetEl.cloneNode(true) as HTMLElement;
    clone.style.transform = '';
    clone.style.width = '100%';

    // Collect all same-origin CSS rules so the downloaded sheet renders identically offline
    let collectedCss = '';
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        if (sheet.cssRules) {
          for (const rule of Array.from(sheet.cssRules)) {
            collectedCss += rule.cssText + '\n';
          }
        }
      } catch {
        // Ignore cross-origin stylesheets
      }
    }

    const safeTitle = (parsedDoc.header.title || 'erhu-jianpu-score')
      .replace(/[<>:"/\\|?*]+/g, '')
      .trim() || 'erhu-jianpu-score';
    const escapedTitle = safeTitle
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapedTitle} - MusoJianpu Sheet Music</title>
  <style>
${collectedCss}
    body {
      background: #f5f5f4 !important;
      color: #161616 !important;
      margin: 0;
      padding: 24px 16px 48px;
      height: auto !important;
      overflow: visible !important;
    }
    .standalone-print-bar {
      max-width: 920px;
      margin: 0 auto 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      color: #444;
    }
    .standalone-print-btn {
      background: #161616;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 8px 16px;
      font-weight: 600;
      cursor: pointer;
    }
    .standalone-print-btn:hover {
      background: #E05A2B;
    }
    .musojianpu-print-sheet > div {
      background: #FFFEFA !important;
      color: #161616 !important;
      border-color: #e5e5e5 !important;
    }
    .musojianpu-print-sheet [class*="text-neutral-100"],
    .musojianpu-print-sheet [class*="text-white"] {
      color: #161616 !important;
    }
    .musojianpu-print-sheet [class*="text-neutral-200"],
    .musojianpu-print-sheet [class*="text-neutral-300"] {
      color: #262626 !important;
    }
    .musojianpu-print-sheet svg path[stroke="#E5E7EB"] {
      stroke: #1A1A1A !important;
    }
    @media print {
      .standalone-print-bar { display: none !important; }
      body, .musojianpu-print-sheet > div { background: #ffffff !important; }
      body { padding: 0 !important; }
    }
  </style>
</head>
<body>
  <div class="standalone-print-bar">
    <span><strong>${escapedTitle}</strong> — Print-ready MusoJianpu Sheet</span>
    <button class="standalone-print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  ${clone.outerHTML}
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeTitle}-print.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [parsedDoc.header.title]);

  // Print sheet music with automatic fallback when running inside a sandboxed preview iframe
  const handlePrintSheet = useCallback(() => {
    let beforePrintFired = false;
    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    try {
      window.print();
    } catch {
      // Blocked by sandbox
    }

    setTimeout(() => {
      window.removeEventListener('beforeprint', onBeforePrint);
      if (!beforePrintFired) {
        downloadPrintableHtml();
        setStatusMsg('Preview iframe blocks the browser print dialog — downloaded a print-ready HTML sheet you can open & print directly.');
        setTimeout(() => setStatusMsg(null), 7000);
      }
    }, 250);
  }, [downloadPrintableHtml]);

  const effectiveLayout = showEditor ? (layout === 'sheet' ? 'split' : layout) : 'sheet';
  const showEditorPane = effectiveLayout !== 'sheet';

  const macroBtnClass = cn(
    'h-7 px-2 rounded-md border text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0',
    isDark
      ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200 hover:bg-white/[0.1] hover:border-white/[0.16]'
      : 'bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50 hover:border-neutral-300'
  );

  return (
    <div className="flex flex-col gap-4 w-full max-w-[1440px] mx-auto">
      {/* Primary MusoJianpu Studio Control Strip (Non-printing) */}
      <div className={cn(
        'no-print rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-3 transition-colors',
        isDark
          ? 'bg-[#17191E] border-white/[0.08] text-neutral-200'
          : 'bg-white border-neutral-200 text-neutral-800'
      )}>
        {/* Left: Erhu Playback + Key / String Position + Degree Shift */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Expressive Erhu Synth Play / Stop */}
          <button
            type="button"
            onClick={handleTogglePlay}
            className={cn(
              'h-8 px-3 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
              isPlaying
                ? 'bg-[#E05A2B] text-white'
                : isDark
                  ? 'bg-white/[0.08] hover:bg-white/[0.14] text-white'
                  : 'bg-neutral-900 hover:bg-neutral-800 text-white'
            )}
            title={parsedDoc.voices ? 'Play all voices together' : `Play score with synthesized ${instrumentPlayLabel} sound`}
          >
            {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? `Stop ${instrumentPlayLabel}` : `Play ${instrumentPlayLabel}`}</span>
          </button>

          {/* Mute single voices, to practise a part against the others */}
          {voiceButtons.length > 0 && (
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Voices">
              {voiceButtons.map(({ key, label }) => {
                const isMuted = mutedVoices.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={!isMuted}
                    onClick={() => setMutedVoices(prev => (isMuted ? prev.filter(k => k !== key) : [...prev, key]))}
                    className={cn(macroBtnClass, isMuted && 'opacity-50 line-through')}
                    title={isMuted ? `${label} is muted. Click to hear it again` : `Mute ${label}`}
                  >
                    {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    <span className="max-w-[8rem] truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tempo Multiplier */}
          <div className="flex items-center gap-1.5 text-xs">
            <Gauge className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <select
              value={playbackTempoScale}
              onChange={e => setPlaybackTempoScale(parseFloat(e.target.value))}
              className={cn(
                'h-7 px-1.5 rounded-md border text-xs font-mono tabular-nums outline-none cursor-pointer',
                isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
              )}
              title="Playback speed multiplier"
            >
              <option value={0.5} className={isDark ? 'bg-neutral-900' : 'bg-white'}>50%</option>
              <option value={0.75} className={isDark ? 'bg-neutral-900' : 'bg-white'}>75%</option>
              <option value={1} className={isDark ? 'bg-neutral-900' : 'bg-white'}>100% ({parsedDoc.header.tempo} BPM)</option>
              <option value={1.15} className={isDark ? 'bg-neutral-900' : 'bg-white'}>115%</option>
              <option value={1.3} className={isDark ? 'bg-neutral-900' : 'bg-white'}>130%</option>
            </select>
          </div>

          <div className={cn('h-4 w-[1px]', isDark ? 'bg-white/10' : 'bg-neutral-200')} />

          {/* Instrument Voice & Notation Selector */}
          <select
            value={activeInstrument}
            onChange={e => {
              const nextInst = e.target.value as InstrumentType;
              onChangeContent(macroSetInstrument(content, nextInst));
              setActiveMacroTab(
                nextInst === 'pipa'
                  ? 'pipa'
                  : nextInst === 'guzheng'
                    ? 'guzheng'
                    : nextInst === 'guqin'
                      ? 'guqin'
                      : nextInst === 'shakuhachi'
                        ? 'shakuhachi'
                        : nextInst === 'dizi' || nextInst === 'xiao'
                          ? 'dizi'
                          : 'bowing'
              );
              if (nextInst !== 'guqin') {
                setGuqinDisplayMode('dual');
              }
              if (nextInst !== 'shakuhachi') {
                setShakuhachiDisplayMode('dual');
              }
            }}
            className={cn(
              'h-7 px-2 rounded-md border text-xs font-semibold outline-none cursor-pointer',
              isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
            )}
            title="Select instrument voice and notation style"
          >
            <option value="erhu" className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>二胡 Erhu</option>
            <option value="pipa" className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>琵琶 Pipa</option>
            <option value="guzheng" className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>古筝 Guzheng</option>
            <option value="guqin" className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>古琴 Guqin</option>
            <option value="dizi" className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>笛子 Dizi</option>
            <option value="xiao" className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>洞箫 Xiao</option>
            <option value="shakuhachi" className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>尺八 Shakuhachi</option>
          </select>

          {/* Guqin Display Mode Switcher: Dual (简谱+减字) | Pure Horizontal (横排) | Pure Vertical Scroll (竖排) */}
          {showGuqinViews && (
            <div
              className={cn(
                'flex items-center p-0.5 rounded-lg border text-[11px] font-medium',
                isDark ? 'bg-white/[0.04] border-white/[0.08]' : 'bg-neutral-100 border-neutral-200'
              )}
              title="Switch Guqin view between Dual (Jianpu + Jianzipu), Pure Horizontal, and Traditional Vertical Scroll"
            >
              {(
                [
                  { id: 'dual', label: '双行 Dual' },
                  { id: 'pure-horizontal', label: '横排 Pure' },
                  { id: 'pure-vertical', label: '竖排 Scroll' }
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGuqinDisplayMode(opt.id)}
                  className={cn(
                    'px-2 py-0.5 rounded-md transition-colors cursor-pointer whitespace-nowrap',
                    guqinDisplayMode === opt.id
                      ? (isDark ? 'bg-[#E05A2B] text-white' : 'bg-white text-neutral-900 shadow-xs')
                      : (isDark ? 'text-neutral-400 hover:text-neutral-200' : 'text-neutral-600 hover:text-neutral-900')
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Shakuhachi Display Mode Switcher: Dual (簡譜+運指) | Kinko-ryu Vertical (琴古縦譜) | Tozan-ryu Vertical (都山縦譜) */}
          {showShakuhachiViews && (
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                className={cn(
                  'flex items-center p-0.5 rounded-lg border text-[11px] font-medium',
                  isDark ? 'bg-white/[0.04] border-white/[0.08]' : 'bg-neutral-100 border-neutral-200'
                )}
                title="Switch Shakuhachi score between Dual Jianpu+Fingerings, Kinko-ryū Vertical, and Tozan-ryū Vertical"
              >
                {(
                  [
                    { id: 'dual', label: '双行 Dual' },
                    { id: 'kinko-vertical', label: '琴古 Kinko' },
                    { id: 'tozan-vertical', label: '都山 Tozan' }
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setShakuhachiDisplayMode(opt.id);
                      if (opt.id === 'kinko-vertical') {
                        setShakuhachiSchool('kinko');
                      } else if (opt.id === 'tozan-vertical') {
                        setShakuhachiSchool('tozan');
                      }
                    }}
                    className={cn(
                      'px-2 py-0.5 rounded-md transition-colors cursor-pointer whitespace-nowrap',
                      shakuhachiDisplayMode === opt.id
                        ? (isDark ? 'bg-[#E05A2B] text-white' : 'bg-white text-neutral-900 shadow-xs')
                        : (isDark ? 'text-neutral-400 hover:text-neutral-200' : 'text-neutral-600 hover:text-neutral-900')
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Dual-mode Kinko / Tozan fingering school toggle */}
              {shakuhachiDisplayMode === 'dual' && (
                <button
                  type="button"
                  onClick={() => {
                    const nextSchool: ShakuhachiSchool = writtenSchool === 'kinko' ? 'tozan' : 'kinko';
                    setShakuhachiSchool(nextSchool);
                    onChangeContent(macroSetShakuhachiSchool(content, nextSchool));
                  }}
                  className={macroBtnClass}
                  title="Switch the fingerings between Kinko-ryū (リ/ウ) and Tozan-ryū (ハ/ピ)"
                >
                  <span>{writtenSchool === 'tozan' ? '流派: 都山' : '流派: 琴古'}</span>
                </button>
              )}

              {/* Free Rhythm (Honkyoku 散拍) vs Metrical Rhythm (拍子) Toggle */}
              <button
                type="button"
                onClick={() => onChangeContent(macroSetRhythmMode(content, isFreeRhythm ? 'metrical' : 'free'))}
                className={cn(
                  macroBtnClass,
                  isFreeRhythm && 'border-[#E05A2B]/50 text-[#E05A2B] bg-[#E05A2B]/10'
                )}
                title={`Toggle between Free Rhythm Honkyoku (${isModern ? 'M:none' : '@time: free'}) and Metrical Rhythm (${isModern ? 'M:4/4' : '@time: 4/4'})`}
              >
                <span>{isFreeRhythm ? '散拍 Free' : `拍子 ${parsedDoc.header.time || '4/4'}`}</span>
              </button>
            </div>
          )}

          {/* Key & String / Fingering / Tube Length Macro Picker */}
          <div className="flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-[#E05A2B] shrink-0" />
            {activeInstrument === 'shakuhachi' ? (
              <select
                value={activeShakuhachiLength.label}
                onChange={e => onChangeContent(macroSetShakuhachiLength(content, e.target.value))}
                className={cn(
                  'h-7 px-2 rounded-md border text-xs font-semibold outline-none cursor-pointer',
                  isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                )}
                title={isModern ? 'Shakuhachi length. The fingerings stay the same, so the music sounds higher or lower' : 'Select Shakuhachi tube length (@length)'}
              >
                {SHAKUHACHI_LENGTHS.map(len => (
                  <option key={len.code} value={len.label} className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>
                    {len.label}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={keyInfo.key}
                onChange={e => onChangeContent(macroSetKey(content, e.target.value))}
                className={cn(
                  'h-7 px-2 rounded-md border text-xs font-semibold outline-none cursor-pointer',
                  isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                )}
                title="Change key signature and tuning (e.g. 1=G)"
              >
                {ERHU_KEYS.map(k => (
                  <option key={k.key} value={k.key} className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>
                    {activeInstrument === 'erhu' ? `${k.label} · ${k.strings}弦` : k.label}
                  </option>
                ))}
              </select>
            )}

            {/* Dizi / Xiao 筒音作X Fingering System Picker */}
            {isWindInstrument && (
              <select
                value={parsedDoc.header.fingering || '筒音作5'}
                onChange={e => onChangeContent(macroSetFingering(content, e.target.value))}
                className={cn(
                  'h-7 px-2 rounded-md border text-xs font-semibold outline-none cursor-pointer',
                  isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                )}
                title="Set Dizi / Xiao all-holes-closed fingering"
              >
                {(['筒音作5', '筒音作2', '筒音作1', '筒音作6', '筒音作3'] as const).map(f => (
                  <option key={f} value={f} className={isDark ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}>
                    {f}
                  </option>
                ))}
              </select>
            )}

            {/* Diatonic Scale Degree Shift Macros */}
            <div className="flex items-center gap-0.5" title="Shift all notes by scale degree. Guqin 减字 and shakuhachi fingerings move along; a note that cannot be fingered keeps only its digit">
              <button
                type="button"
                onClick={() => onChangeContent(macroShiftScaleDegrees(content, -1))}
                className={cn(
                  'h-7 px-1.5 rounded-md border text-xs font-mono transition-colors cursor-pointer',
                  isDark ? 'border-white/[0.08] hover:bg-white/[0.08] text-neutral-300' : 'border-neutral-200 hover:bg-neutral-100 text-neutral-700'
                )}
                title="Shift all notes down 1 scale degree"
              >
                -1°
              </button>
              <button
                type="button"
                onClick={() => onChangeContent(macroShiftScaleDegrees(content, 1))}
                className={cn(
                  'h-7 px-1.5 rounded-md border text-xs font-mono transition-colors cursor-pointer',
                  isDark ? 'border-white/[0.08] hover:bg-white/[0.08] text-neutral-300' : 'border-neutral-200 hover:bg-neutral-100 text-neutral-700'
                )}
                title="Shift all notes up 1 scale degree"
              >
                +1°
              </button>
            </div>
          </div>

          {/* Unboxed Score Stats Metadata */}
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-neutral-500 tabular-nums">
            <span aria-hidden="true">·</span>
            <span>{parsedDoc.totalMeasures} bars</span>
            <span aria-hidden="true">·</span>
            <span>{parsedDoc.totalNotes} notes</span>
          </div>
        </div>

        {/* Right: Templates, Display Options, Layout Switcher, Print */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Repertoire Template Picker */}
          <div className="relative" ref={templateMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsTemplateMenuOpen(prev => {
                  const next = !prev;
                  if (next && templateMenuRef.current) {
                    const rect = templateMenuRef.current.getBoundingClientRect();
                    const menuWidth = 264;
                    const wouldOverflowRight = rect.left + menuWidth > window.innerWidth - 16;
                    const fitsOnLeft = rect.right - menuWidth >= 16;
                    setTemplateMenuAlign(wouldOverflowRight && fitsOnLeft ? 'right' : 'left');
                    // Ends above the toolbar at the bottom of the window.
                    setTemplateMenuHeight(Math.max(200, window.innerHeight - rect.bottom - 68));
                  }
                  return next;
                });
              }}
              className={macroBtnClass}
              title="Load a MusoJianpu template"
            >
              <span>Templates</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {isTemplateMenuOpen && (
              <div style={{ maxHeight: templateMenuHeight }} className={cn(
                'absolute top-full mt-1.5 w-64 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain custom-scrollbar rounded-xl border p-1.5 shadow-xl z-40',
                templateMenuAlign === 'right' ? 'right-0' : 'left-0',
                isDark ? 'bg-[#181A1F] border-white/[0.12] text-neutral-200' : 'bg-white border-neutral-200 text-neutral-800'
              )}>
                <div className="px-2 py-1 text-[11px] font-semibold text-neutral-400">
                  MusoJianpu Repertoire & Templates
                </div>
                {MUSOJIANPU_TEMPLATES.map(tpl => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      if (onLoadTemplate) {
                        onLoadTemplate(tpl.content, tpl.title);
                      } else {
                        onChangeContent(tpl.content);
                        onChangeTitle?.(tpl.title);
                      }
                      const tplInstrument = parseMusoJianpuScore(tpl.content).header.instrument;
                      if (tplInstrument === 'pipa') {
                        setActiveMacroTab('pipa');
                        setGuqinDisplayMode('dual');
                        setShakuhachiDisplayMode('dual');
                      } else if (tplInstrument === 'guzheng') {
                        setActiveMacroTab('guzheng');
                        setGuqinDisplayMode('dual');
                        setShakuhachiDisplayMode('dual');
                      } else if (tplInstrument === 'guqin') {
                        setActiveMacroTab('guqin');
                        setGuqinDisplayMode(tpl.id === 'guqin-pure' ? 'pure-vertical' : 'dual');
                        setShakuhachiDisplayMode('dual');
                      } else if (tplInstrument === 'shakuhachi') {
                        setActiveMacroTab('shakuhachi');
                        setGuqinDisplayMode('dual');
                        if (tpl.id === 'shakuhachi-honkyoku') {
                          setShakuhachiSchool('kinko');
                          setShakuhachiDisplayMode('kinko-vertical');
                        } else {
                          setShakuhachiSchool('tozan');
                          setShakuhachiDisplayMode('dual');
                        }
                      } else if (tplInstrument === 'dizi' || tplInstrument === 'xiao') {
                        setActiveMacroTab('dizi');
                        setGuqinDisplayMode('dual');
                        setShakuhachiDisplayMode('dual');
                      } else {
                        setActiveMacroTab('bowing');
                        setGuqinDisplayMode('dual');
                        setShakuhachiDisplayMode('dual');
                      }
                      setCursorOffset(null);
                      setIsTemplateMenuOpen(false);
                    }}
                    className={cn(
                      'w-full text-left px-2.5 py-2 rounded-lg transition-colors cursor-pointer',
                      isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-neutral-100'
                    )}
                  >
                    <div className="text-xs font-semibold">{tpl.title}</div>
                    <div className="text-[11px] text-neutral-500">{tpl.subtitle}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Fingering Numerals Toggle (Chinese 一二三四 vs Arabic 1234) */}
          <button
            type="button"
            onClick={() => onFingeringStyleChange(fingeringStyle === 'chinese' ? 'arabic' : 'chinese')}
            className={macroBtnClass}
            title="Switch Erhu fingering numerals between Chinese (一二三四) and Arabic (1234)"
          >
            <span>{fingeringStyle === 'chinese' ? '指法: 一二三' : 'Finger: 123'}</span>
          </button>

          {/* Sheet Surface Mode Toggle (Warm Paper vs Dark Stage) */}
          <button
            type="button"
            onClick={() => onPaperThemeChange(paperTheme === 'paper' ? 'adaptive' : 'paper')}
            className={cn(
              macroBtnClass,
              paperTheme === 'adaptive' && 'border-[#E05A2B]/50 text-[#E05A2B] bg-[#E05A2B]/10'
            )}
            title={
              paperTheme === 'paper'
                ? 'Sheet surface: Warm Paper (click to switch to low-glare Dark Stage mode)'
                : 'Sheet surface: Dark Stage mode (click to switch to Warm Paper)'
            }
          >
            {paperTheme === 'paper' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{paperTheme === 'paper' ? 'Paper' : 'Stage'}</span>
          </button>

          {/* Layout Segmented Control */}
          <div className={cn(
            'flex items-center p-0.5 rounded-lg border',
            isDark ? 'bg-white/[0.04] border-white/[0.08]' : 'bg-neutral-100 border-neutral-200'
          )}>
            <button
              type="button"
              onClick={() => onLayoutChange('split')}
              className={cn(
                'p-1 rounded-md transition-colors cursor-pointer',
                effectiveLayout === 'split'
                  ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-neutral-900 shadow-sm')
                  : 'text-neutral-400 hover:text-neutral-200'
              )}
              title="Side-by-side Split Workbench"
            >
              <Columns2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onLayoutChange('stacked')}
              className={cn(
                'p-1 rounded-md transition-colors cursor-pointer',
                effectiveLayout === 'stacked'
                  ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-neutral-900 shadow-sm')
                  : 'text-neutral-400 hover:text-neutral-200'
              )}
              title="Stacked Editor & Sheet"
            >
              <Rows2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onLayoutChange('sheet')}
              className={cn(
                'p-1 rounded-md transition-colors cursor-pointer',
                effectiveLayout === 'sheet'
                  ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-neutral-900 shadow-sm')
                  : 'text-neutral-400 hover:text-neutral-200'
              )}
              title="Reader / Music Stand View"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Guqin Jianzipu Visual Reference (减字谱图典) */}
          {showGuqinViews && (
            <button
              type="button"
              onClick={() => setIsJianziRefOpen(true)}
              className={cn(macroBtnClass, isJianziRefOpen && 'border-[#E05A2B]/50 text-[#E05A2B] bg-[#E05A2B]/10')}
              title="Open interactive Guqin Jianzipu reference & glyph glossary (减字谱图典)"
            >
              <span className="font-serif font-bold text-[#E05A2B] leading-none">谱</span>
              <span className="hidden sm:inline">Jianzipu Ref</span>
            </button>
          )}

          {/* Shakuhachi Notation Reference (尺八譜図典) */}
          {showShakuhachiViews && (
            <button
              type="button"
              onClick={() => setIsShakuhachiRefOpen(true)}
              className={cn(macroBtnClass, isShakuhachiRefOpen && 'border-[#E05A2B]/50 text-[#E05A2B] bg-[#E05A2B]/10')}
              title="Open interactive Shakuhachi Kinko/Tozan & Jin Nyodo reference (尺八譜図典)"
            >
              <span className="font-serif font-bold text-[#E05A2B] leading-none">竹</span>
              <span className="hidden sm:inline">Shakuhachi Ref</span>
            </button>
          )}

          {/* Note Entry (MIDI & Virtual Keyboard) Toggle */}
          <button
            type="button"
            onClick={() => setIsNoteEntryOpen(prev => !prev)}
            className={cn(
              macroBtnClass,
              isNoteEntryOpen && 'bg-[#E05A2B] border-[#E05A2B] text-white hover:bg-[#c8491c] hover:border-[#c8491c]'
            )}
            title="Enter Jianpu notes freely via MIDI keyboard, virtual keyboard, or QWERTY shortcuts"
          >
            <Piano className="w-3.5 h-3.5" />
            <span>Note Entry</span>
          </button>

          {/* Syntax & Macro Guide Toggle */}
          <button
            type="button"
            onClick={() => setShowGuide(prev => !prev)}
            className={cn(macroBtnClass, showGuide && 'border-[#E05A2B]/50 text-[#E05A2B] bg-[#E05A2B]/10')}
            title="Show MusoJianpu syntax & keyboard shortcut reference"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          {/* Print Sheet */}
          <button
            type="button"
            onClick={handlePrintSheet}
            className={macroBtnClass}
            title="Print clean MusoJianpu sheet music (downloads print-ready HTML if blocked in embedded preview)"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </div>

      {/* Subtle Toast for Status Messages */}
      {statusMsg && (
        <div className={cn(
          'no-print px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between',
          isDark ? 'bg-white/[0.06] border-white/10 text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-700'
        )}>
          <div className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-500" />
            <span>{statusMsg}</span>
          </div>
          <button type="button" onClick={() => setStatusMsg(null)} className="cursor-pointer opacity-60 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Collapsible Syntax & Shortcut Quick Guide */}
      {showGuide && (
        <div className={cn(
          'no-print rounded-xl border p-4 text-xs transition-colors',
          isDark ? 'bg-[#17191E] border-white/[0.08] text-neutral-300' : 'bg-neutral-50 border-neutral-200 text-neutral-700'
        )}>
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold text-sm text-neutral-900 dark:text-white">
              MusoJianpu Text Notation & Macro Shortcuts
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {isModern ? <JianpuGuide /> : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 leading-relaxed">
            <div className="space-y-1">
              <div className="font-semibold text-neutral-900 dark:text-neutral-100">Notes, Chords &amp; Nested Slurs</div>
              <div><code className="font-mono text-[#E05A2B]">1–7</code> notes · <code className="font-mono text-[#E05A2B]">0</code> rest · <code className="font-mono text-[#E05A2B]">-</code> prolong · <code className="font-mono text-[#E05A2B]">' / ,</code> octaves</div>
              <div><code className="font-mono text-[#E05A2B]">&lt;1 3 5&gt;/</code> or <code className="font-mono text-[#E05A2B]">1+3+5/</code> vertical chords · <code className="font-mono text-[#E05A2B]">5/6/</code> 8ths · <code className="font-mono text-[#E05A2B]">//</code> 16ths</div>
              <div><code className="font-mono text-[#E05A2B]">((1/ 2/) (3/ 5/))</code> nested phrasing + articulation slurs (<kbd className="font-mono">Alt+S</kbd>)</div>
              <div><code className="font-mono text-[#E05A2B]">^5/</code> or <code className="font-mono text-[#E05A2B]">{'^{5/6/}'}</code> grace note · <code className="font-mono text-[#E05A2B]">&lt;( ... )</code> / <code className="font-mono text-[#E05A2B]">&gt;( ... )</code> hairpins</div>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-neutral-900 dark:text-neutral-100">East Asian Instrument Markings</div>
              <div><code className="font-mono text-[#E05A2B]">@instrument:</code> <code className="font-mono">erhu</code> · <code className="font-mono">pipa</code> · <code className="font-mono">guzheng</code> · <code className="font-mono">guqin</code> · <code className="font-mono">dizi</code> · <code className="font-mono">xiao</code> · <code className="font-mono">shakuhachi</code></div>
              <div><span className="font-semibold">Erhu / Pipa / Guzheng:</span> <code className="font-mono text-[#E05A2B]">{'{pull,push,vib}'}</code> · <code className="font-mono text-[#E05A2B]">{'{tan,lun,sao}'}</code> · <code className="font-mono text-[#E05A2B]">{'{tuo,cuo,yao,gua}'}</code></div>
              <div>
                <span className="font-semibold">Guqin 减字谱:</span>{' '}
                <code className="font-mono text-[#E05A2B]">{'{散勾一}'}</code> · <code className="font-mono text-[#E05A2B]">{'{名九勾六,绰,吟}'}</code> ·{' '}
                <button
                  type="button"
                  onClick={() => setIsJianziRefOpen(true)}
                  className="text-[#E05A2B] hover:underline font-medium cursor-pointer"
                >
                  Jianzipu Ref →
                </button>
              </div>
              <div>
                <span className="font-semibold">Shakuhachi 尺八:</span>{' '}
                <code className="font-mono text-[#E05A2B]">@school: kinko|tozan</code> · <code className="font-mono text-[#E05A2B]">@time: free</code> · <code className="font-mono text-[#E05A2B]">{'{ロ,萎し,長,"静かに"}'}</code> ·{' '}
                <button
                  type="button"
                  onClick={() => setIsShakuhachiRefOpen(true)}
                  className="text-[#E05A2B] hover:underline font-medium cursor-pointer"
                >
                  Shakuhachi Ref →
                </button>
              </div>
              <div><span className="font-semibold">Dizi / Xiao:</span> <code className="font-mono text-[#E05A2B]">@fingering: 筒音作5</code> · <code className="font-mono text-[#E05A2B]">{'{breath,tu,dtu,huashe,qizhen,die,da,zeng,li,duo,bo}'}</code></div>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-neutral-900 dark:text-neutral-100">Repeats, Navigation &amp; Structure</div>
              <div><code className="font-mono text-[#E05A2B]">|: ... :|</code> / <code className="font-mono text-[#E05A2B]">:||:</code> repeats · <code className="font-mono text-[#E05A2B]">[1.</code> <code className="font-mono text-[#E05A2B]">[2.</code> endings</div>
              <div><code className="font-mono text-[#E05A2B]">[segno]</code> <code className="font-mono text-[#E05A2B]">[coda]</code> <code className="font-mono text-[#E05A2B]">[to coda]</code> <code className="font-mono text-[#E05A2B]">[fine]</code> <code className="font-mono text-[#E05A2B]">[dc al fine]</code> <code className="font-mono text-[#E05A2B]">[ds al coda]</code> <code className="font-mono text-[#E05A2B]">[segue]</code></div>
              <div><code className="font-mono text-[#E05A2B]">S:</code> section · <code className="font-mono text-[#E05A2B]">L:</code> aligned lyrics · <code className="font-mono text-[#E05A2B]">T:</code> note · <kbd className="font-mono">Ctrl/Cmd+J</kbd> BPM</div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Main Split / Stacked / Sheet Workspace */}
      <div
        className={cn(
          'grid gap-5 items-start w-full',
          effectiveLayout === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        )}
      >
        {/* Editor + MusoJianpu Macro Ribbon Pane */}
        {showEditorPane && (
          <div
            className={cn(
              'no-print flex flex-col rounded-xl border overflow-hidden transition-colors',
              effectiveLayout === 'split' ? 'lg:col-span-5 lg:sticky lg:top-2' : 'w-full',
              isDark ? 'bg-[#17191E] border-white/[0.08]' : 'bg-white border-neutral-200'
            )}
          >
            {/* MusoJianpu Macro Ribbon Header Tabs */}
            <div className={cn(
              'flex items-center justify-between gap-2 px-3 py-2 border-b overflow-x-auto no-scrollbar',
              isDark ? 'border-white/[0.08] bg-white/[0.02]' : 'border-neutral-200 bg-neutral-50/80'
            )}>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'bowing', label: 'Erhu 弓法' },
                    { id: 'pipa', label: 'Pipa 琵琶' },
                    { id: 'guzheng', label: 'Guzheng 古筝' },
                    { id: 'guqin', label: 'Guqin 古琴' },
                    { id: 'dizi', label: 'Dizi/Xiao 笛箫' },
                    { id: 'shakuhachi', label: 'Shakuhachi 尺八' },
                    { id: 'fingering', label: 'Fingers 指法' },
                    { id: 'ornaments', label: 'Ornaments 技巧' },
                    { id: 'rhythm', label: 'Pitch & Chords' },
                    { id: 'structure', label: 'Bars & Dynamics' }
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveMacroTab(tab.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0',
                      activeMacroTab === tab.id
                        ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-neutral-900 shadow-xs border border-neutral-200/80')
                        : (isDark ? 'text-neutral-400 hover:text-neutral-200' : 'text-neutral-600 hover:text-neutral-900')
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Macro Ribbon Action Bar */}
            <div className={cn(
              'px-3 py-2 border-b flex flex-wrap items-center gap-1.5',
              isDark ? 'border-white/[0.06] bg-white/[0.01]' : 'border-neutral-100 bg-white'
            )}>
              {activeMacroTab === 'bowing' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'pull'))} className={macroBtnClass} title="Pull Bow / Down-bow (Alt+L)">
                    <span className="font-bold text-[#E05A2B]">Π</span> 拉弓
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'push'))} className={macroBtnClass} title="Push Bow / Up-bow (Alt+T)">
                    <span className="font-bold text-[#E05A2B]">V</span> 推弓
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleSlur(t, f, e))} className={macroBtnClass} title="Wrap / Unwrap Slur or Nested Phrasing Slur 连音线 (Alt+S)">
                    <span>⌒</span> 连音 ( )
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'trem'))} className={macroBtnClass} title="Tremolo Bow 颤弓">
                    <span className="font-mono">///</span> 颤弓
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'stacc'))} className={macroBtnClass} title="Staccato / Martelé 顿弓">
                    <span>▼</span> 顿弓
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'spicc'))} className={macroBtnClass} title="Spiccato 跳弓">
                    <span>·</span> 跳弓
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'pizz'))} className={macroBtnClass} title="Pizzicato 拨弦">
                    <span className="font-bold">+</span> 拨弦
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'retake'))} className={macroBtnClass} title="Bow Retake / Breath 换弓">
                    <span>’</span> 换弓
                  </button>
                </>
              )}

              {activeMacroTab === 'pipa' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'tan'))} className={macroBtnClass} title="Pipa inward index pluck (tan)">↙ 弹</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'tiao'))} className={macroBtnClass} title="Pipa outward index pluck (tiao)">↗ 挑</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'gun'))} className={macroBtnClass} title="Pipa rapid tan-tiao alternation (gun)">※ 滚</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'lun'))} className={macroBtnClass} title="Pipa five-finger roll (lun)">轮指</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'banlun'))} className={macroBtnClass} title="Pipa half roll (banlun)">半轮</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'sao'))} className={macroBtnClass} title="Pipa downward strum across strings (sao)">↙ 扫</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'fu'))} className={macroBtnClass} title="Pipa upward strum across strings (fu)">↗ 拂</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'fen'))} className={macroBtnClass} title="Pipa outward split chord (fen)">分</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'zhi'))} className={macroBtnClass} title="Pipa inward pinch chord (zhi)">摭</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'jiao'))} className={macroBtnClass} title="Twisted-string effect (jiao)">⊗ 绞弦</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'sha'))} className={macroBtnClass} title="Muted percussive click (sha)">× 煞音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'dai'))} className={macroBtnClass} title="Left-hand pull-off (dai)">带起</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'tuixian'))} className={macroBtnClass} title="Push string (tuixian)">推弦</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'laxian'))} className={macroBtnClass} title="Pull string (laxian)">拉弦</button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 's1'))} className={macroBtnClass} title="1st String 子弦 (s1)">一弦</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 's2'))} className={macroBtnClass} title="2nd String 中弦 (s2)">二弦</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 's3'))} className={macroBtnClass} title="3rd String 老弦 (s3)">三弦</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 's4'))} className={macroBtnClass} title="4th String 缠弦 (s4)">四弦</button>
                </>
              )}

              {activeMacroTab === 'guzheng' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'tuo'))} className={macroBtnClass} title="Thumb outward (tuo)">∟ 托</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'pi'))} className={macroBtnClass} title="Thumb inward (pi)">┐ 劈</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'mo'))} className={macroBtnClass} title="Index inward (mo)">╲ 抹</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'tiao'))} className={macroBtnClass} title="Index outward (tiao)">╱ 挑</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'gou'))} className={macroBtnClass} title="Middle inward (gou)">⌒ 勾</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'ti'))} className={macroBtnClass} title="Middle outward (ti)">剔</button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'cuo'))} className={macroBtnClass} title="Octave pinch (cuo)">大撮</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'xiaocuo'))} className={macroBtnClass} title="Small pinch (xiaocuo)">小撮</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'yao'))} className={macroBtnClass} title="Thumb rapid tremolo (yao)">彡 摇指</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'arp'))} className={macroBtnClass} title="Arpeggio rolled chord (arp)">〰 琶音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'gua'))} className={macroBtnClass} title="Upward glissando sweep (gua)">↗ 刮奏</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'guadown'))} className={macroBtnClass} title="Downward glissando sweep (guadown)">↘ 下刮</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'huazhi'))} className={macroBtnClass} title="Ornamental flourish (huazhi)">花指</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'an'))} className={macroBtnClass} title="Left-hand pitch press (an)">按音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'dian'))} className={macroBtnClass} title="Left-hand quick press-release (dian)">点音</button>
                </>
              )}

              {activeMacroTab === 'guqin' && (
                <>
                  {/* Compact Inline Jianzi Character Builder */}
                  <div className="flex flex-wrap items-center gap-1">
                    <select
                      value={jzMode}
                      onChange={e => setJzMode(e.target.value as 'san' | 'fan' | GuqinLeftFinger)}
                      className={cn(
                        'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                        isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                      )}
                      title="Sound type or left-hand finger (散音 / 泛音 / 大食中名跪)"
                    >
                      <option value="san" className={isDark ? 'bg-neutral-900' : 'bg-white'}>散音 (Open)</option>
                      <option value="da" className={isDark ? 'bg-neutral-900' : 'bg-white'}>大指</option>
                      <option value="shi" className={isDark ? 'bg-neutral-900' : 'bg-white'}>食指</option>
                      <option value="zhong" className={isDark ? 'bg-neutral-900' : 'bg-white'}>中指</option>
                      <option value="ming" className={isDark ? 'bg-neutral-900' : 'bg-white'}>名指</option>
                      <option value="gui" className={isDark ? 'bg-neutral-900' : 'bg-white'}>跪指</option>
                      <option value="fan" className={isDark ? 'bg-neutral-900' : 'bg-white'}>泛音 (Harm)</option>
                    </select>

                    {jzMode !== 'san' && (
                      <select
                        value={jzHui}
                        onChange={e => setJzHui(e.target.value)}
                        className={cn(
                          'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                          isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                        )}
                        title="Hui position (徽位)"
                      >
                        {JIANZI_HUI_OPTIONS.map(h => (
                          <option key={h.v} value={h.v} className={isDark ? 'bg-neutral-900' : 'bg-white'}>
                            {h.l}
                          </option>
                        ))}
                      </select>
                    )}

                    <select
                      value={jzStroke}
                      onChange={e => setJzStroke(e.target.value as GuqinRightStroke)}
                      className={cn(
                        'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                        isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                      )}
                      title="Right-hand plucking stroke (指法)"
                    >
                      {(
                        [
                          { v: 'gou', l: '勾' },
                          { v: 'tiao', l: '挑' },
                          { v: 'mo', l: '抹' },
                          { v: 'ti', l: '剔' },
                          { v: 'da', l: '打' },
                          { v: 'zhai', l: '摘' },
                          { v: 'tuo', l: '托' },
                          { v: 'pi', l: '劈' },
                          { v: 'cuo', l: '撮' },
                          { v: 'fancuo', l: '反撮' },
                          { v: 'li', l: '历' },
                          { v: 'lun', l: '轮' },
                          { v: 'gun', l: '滚' },
                          { v: 'fu', l: '拂' }
                        ] as const
                      ).map(st => (
                        <option key={st.v} value={st.v} className={isDark ? 'bg-neutral-900' : 'bg-white'}>
                          {st.l}
                        </option>
                      ))}
                    </select>

                    <select
                      value={jzString1}
                      onChange={e => setJzString1(parseInt(e.target.value, 10))}
                      className={cn(
                        'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                        isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                      )}
                      title="String number (一至七弦)"
                    >
                      {[1, 2, 3, 4, 5, 6, 7].map(n => (
                        <option key={n} value={n} className={isDark ? 'bg-neutral-900' : 'bg-white'}>
                          {GUQIN_STRING_CHINESE[n]}弦
                        </option>
                      ))}
                    </select>

                    {(jzStroke === 'cuo' || jzStroke === 'fancuo') && (
                      <select
                        value={jzString2}
                        onChange={e => setJzString2(parseInt(e.target.value, 10))}
                        className={cn(
                          'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                          isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                        )}
                        title="Second string for 撮 pinch"
                      >
                        {[1, 2, 3, 4, 5, 6, 7].map(n => (
                          <option key={n} value={n} className={isDark ? 'bg-neutral-900' : 'bg-white'}>
                            +{GUQIN_STRING_CHINESE[n]}弦
                          </option>
                        ))}
                      </select>
                    )}

                    {/* A stopped 撮: the second string is open unless it has a finger of its own */}
                    {isModern && (jzStroke === 'cuo' || jzStroke === 'fancuo') && jzMode !== 'san' && jzMode !== 'fan' && (
                      <>
                        <select
                          value={jzFinger2}
                          onChange={e => setJzFinger2(e.target.value as 'san' | GuqinLeftFinger)}
                          className={cn(
                              'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                              isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                            )}
                          title="How the second string is held"
                        >
                          {([['san', '散'], ['da', '大指'], ['shi', '食指'], ['zhong', '中指'], ['ming', '名指'], ['gui', '跪指']] as const).map(([v, l]) => (
                            <option key={v} value={v} className={isDark ? 'bg-neutral-900' : 'bg-white'}>{l}</option>
                          ))}
                        </select>
                        {jzFinger2 !== 'san' && (
                          <select
                            value={jzHui2}
                            onChange={e => setJzHui2(e.target.value)}
                            className={cn(
                              'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                              isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                            )}
                            title="Hui position of the second string"
                          >
                            {JIANZI_HUI_OPTIONS.map(h => (
                              <option key={h.v} value={h.v} className={isDark ? 'bg-neutral-900' : 'bg-white'}>{h.l}</option>
                            ))}
                          </select>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (guqinDisplayMode === 'dual') {
                          runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, builtJianziToken));
                        } else {
                          runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, `{${builtJianziToken}} `));
                        }
                      }}
                      className={cn(
                        'h-7 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                        'bg-[#E05A2B] hover:bg-[#c8491c] text-white'
                      )}
                      title={
                        guqinDisplayMode === 'dual'
                          ? `Attach ${builtJianziToken} to the note under cursor`
                          : `Insert standalone pure Jianzipu glyph ${builtJianziToken}`
                      }
                    >
                      + {builtJianziToken}
                    </button>
                  </div>

                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />

                  {/* Left-hand Guqin expression modifiers */}
                  {(
                    [
                      { k: '绰', t: 'Slide in from below' },
                      { k: '注', t: 'Slide in from above' },
                      { k: '吟', t: 'Gentle vibrato' },
                      { k: '猱', t: 'Wide slow vibrato' },
                      { k: '上七六', t: 'Slide up to 7.6 hui' },
                      { k: '下九', t: 'Slide down to 9th hui' },
                      { k: '撞', t: 'Quick pitch bump' },
                      { k: '掐起', t: 'Left-hand pull-off' },
                      { k: '进复', t: 'Advance & return' },
                      { k: '退复', t: 'Retreat & return' },
                      { k: '泛起', t: 'Harmonics begin' },
                      { k: '泛止', t: 'Harmonics end' }
                    ] as const
                  ).map(act => (
                    <button
                      key={act.k}
                      type="button"
                      onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, act.k))}
                      className={macroBtnClass}
                      title={act.t}
                    >
                      {act.k}
                    </button>
                  ))}

                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />

                  <button
                    type="button"
                    onClick={() => setIsJianziRefOpen(true)}
                    className={cn(
                      macroBtnClass,
                      'border-[#E05A2B]/40 text-[#E05A2B] hover:bg-[#E05A2B]/10'
                    )}
                    title="Open visual Guqin Jianzipu Reference (减字谱图典)"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>减字谱图典 Reference</span>
                  </button>
                </>
              )}

              {activeMacroTab === 'dizi' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'breath'))} className={macroBtnClass} title="Breath mark 换气 (breath)">
                    <span className="font-bold text-[#E05A2B]">V</span> 换气
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'circ'))} className={macroBtnClass} title="Circular breathing 循环换气 (circ)">↻ 循环</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'tu'))} className={macroBtnClass} title="Single tonguing 单吐 (tu)">
                    <span className="font-bold">T</span> 单吐
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'dtu'))} className={macroBtnClass} title="Double tonguing 双吐 (dtu)">
                    <span className="font-bold">TK</span> 双吐
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'ttu'))} className={macroBtnClass} title="Triple tonguing 三吐 (ttu)">
                    <span className="font-bold">TTK</span> 三吐
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'huashe'))} className={macroBtnClass} title="Flutter-tongue 花舌 (huashe)">※ 花舌</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'qizhen'))} className={macroBtnClass} title="Breath vibrato 气震音 (qizhen)">气震音</button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'die'))} className={macroBtnClass} title="Upper-neighbor fleeting grace 叠音 (die)">又 叠音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'da'))} className={macroBtnClass} title="Finger tap 打音 (da)">丁 打音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'zeng'))} className={macroBtnClass} title="Trailing grace ornament 赠音 (zeng)">赠 赠音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'li'))} className={macroBtnClass} title="Upward rapid scale run 历音 (li)">↗ 历音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'lidown'))} className={macroBtnClass} title="Downward rapid scale run 下历音 (lidown)">↘ 下历</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'duo'))} className={macroBtnClass} title="Percussive chop 剁音 (duo)">剁 剁音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'feizhi'))} className={macroBtnClass} title="Flying-finger rapid sweep 飞指 (feizhi)">飞 飞指</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'bo'))} className={macroBtnClass} title="Mordent 波音 (bo)">〰 波音</button>
                </>
              )}

              {activeMacroTab === 'shakuhachi' && (
                <>
                  {/* Compact Inline Shakuhachi Note Builder (Register + Katakana + Meri/Kari) */}
                  <div className="flex flex-wrap items-center gap-1">
                    <select
                      value={shReg}
                      onChange={e => setShReg(e.target.value as ShakuhachiRegister)}
                      className={cn(
                        'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                        isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                      )}
                      title="Register (乙 Otsu / 甲 Kan / 大甲 Dai-kan)"
                    >
                      <option value="otsu" className={isDark ? 'bg-neutral-900' : 'bg-white'}>乙 (Otsu)</option>
                      <option value="kan" className={isDark ? 'bg-neutral-900' : 'bg-white'}>甲 (Kan)</option>
                      <option value="daikan" className={isDark ? 'bg-neutral-900' : 'bg-white'}>大甲 (Dai-kan)</option>
                    </select>

                    {isModern ? (
                      <>
                        <select
                          value={shakuhachiCard.token}
                          onChange={e => {
                            setShSign(e.target.value);
                            const { register } = shakuhachiCards.find(c => c.token === e.target.value) ?? {};
                            if (register) setShReg(register);
                          }}
                          className={cn(
                            'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                            isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                          )}
                          title="Shakuhachi fingering"
                        >
                          {shakuhachiCards.map(c => (
                            <option key={c.token} value={c.token} className={isDark ? 'bg-neutral-900' : 'bg-white'}>{c.token} ({c.romaji})</option>
                          ))}
                        </select>
                        <select
                          value={shMarkHere}
                          onChange={e => setShMark(e.target.value)}
                          className={cn(
                            'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                            isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                          )}
                          title="Meri / Kari pitch shading"
                        >
                          {(writtenSchool === 'tozan'
                            ? [['', '本音 (Natural)'], ['メ', 'メ (Meri)'], ['半', '半 (Han-on)'], ['大メ', '大メ (Dai-meri)'], ['カ', 'カ (Kari)']]
                            : [['', '本音 (Natural)'], ['中メ', '中メ (Chū-meri)'], ['メ', 'メ (Meri)'], ['大メ', '大メ (Dai-meri)'], ['カ', 'カ (Kari)']]
                          ).map(([mark, label]) => (
                            <option key={mark} value={mark} className={isDark ? 'bg-neutral-900' : 'bg-white'}>{label}</option>
                          ))}
                        </select>
                      </>
                    ) : (
                    <>
                    <select
                      value={shPitch}
                      onChange={e => setShPitch(e.target.value as ShakuhachiPitchName)}
                      className={cn(
                        'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                        isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                      )}
                      title="Shakuhachi fingering syllable"
                    >
                      <option value="ro" className={isDark ? 'bg-neutral-900' : 'bg-white'}>ロ (Ro · D)</option>
                      <option value="tsu" className={isDark ? 'bg-neutral-900' : 'bg-white'}>ツ (Tsu · F)</option>
                      <option value="re" className={isDark ? 'bg-neutral-900' : 'bg-white'}>レ (Re · G)</option>
                      <option value="chi" className={isDark ? 'bg-neutral-900' : 'bg-white'}>チ (Chi · A)</option>
                      <option value={effectiveShakuhachiSchool === 'tozan' ? 'ha' : 'ri'} className={isDark ? 'bg-neutral-900' : 'bg-white'}>
                        {effectiveShakuhachiSchool === 'tozan' ? 'ハ (Ha · C)' : 'リ (Ri · C)'}
                      </option>
                      <option value="hi" className={isDark ? 'bg-neutral-900' : 'bg-white'}>ヒ (Hi · D)</option>
                      <option value="u" className={isDark ? 'bg-neutral-900' : 'bg-white'}>ウ (U · Kinko)</option>
                      <option value="i" className={isDark ? 'bg-neutral-900' : 'bg-white'}>イ (I · Kinko)</option>
                      <option value="pi" className={isDark ? 'bg-neutral-900' : 'bg-white'}>ピ (Pi · Tozan)</option>
                    </select>

                    <select
                      value={shMeriKari}
                      onChange={e => setShMeriKari(e.target.value as ShakuhachiMeriKari | '')}
                      className={cn(
                        'h-7 px-1.5 rounded-md border text-xs font-medium outline-none cursor-pointer',
                        isDark ? 'bg-white/[0.04] border-white/[0.08] text-neutral-200' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                      )}
                      title="Meri / Kari pitch shading"
                    >
                      <option value="" className={isDark ? 'bg-neutral-900' : 'bg-white'}>本音 (Natural)</option>
                      <option value="meri" className={isDark ? 'bg-neutral-900' : 'bg-white'}>メ (Meri -1)</option>
                      <option value="chumeri" className={isDark ? 'bg-neutral-900' : 'bg-white'}>中メ (Chū-meri)</option>
                      <option value="daimeri" className={isDark ? 'bg-neutral-900' : 'bg-white'}>大メ (Dai-meri -2)</option>
                      <option value="kari" className={isDark ? 'bg-neutral-900' : 'bg-white'}>カ (Kari +1)</option>
                    </select>
                    </>
                    )}

                    <button
                      type="button"
                      disabled={isModern && !modernShakuhachiSound}
                      onClick={() => {
                        if (shakuhachiDisplayMode === 'dual' && !isFreeRhythm) {
                          runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, builtShakuhachiToken));
                        } else {
                          runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, `{${builtShakuhachiToken}} `));
                        }
                      }}
                      className="h-7 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap bg-[#E05A2B] hover:bg-[#c8491c] text-white"
                      title={
                        shakuhachiDisplayMode === 'dual' && !isFreeRhythm
                          ? `Attach ${builtShakuhachiToken} to the note under cursor`
                          : `Insert standalone Shakuhachi note ${builtShakuhachiToken}`
                      }
                    >
                      + {builtShakuhachiToken}{isModern && ` · ${modernShakuhachiSound ?? '–'}`}
                    </button>
                  </div>

                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />

                  {/* Pitch Bends & Glides */}
                  {(
                    [
                      { k: '萎し', l: '萎し', t: 'Nayashi: bloom up from meri' },
                      { k: '擦り上げ', l: '↗擦上', t: 'Suri-age upward glide' },
                      { k: '擦り下げ', l: '↘擦下', t: 'Suri-sage downward glide' },
                      { k: 'メリ込み', l: 'メ込', t: 'Merikomi tail dip into meri' },
                      { k: '反り', l: '反り', t: 'Sori upward scoop' },
                      { k: '落とし', l: '落とし', t: 'Jin Nyodo Otoshi sharp drop-off' }
                    ] as const
                  ).map(b => (
                    <button
                      key={b.k}
                      type="button"
                      onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, b.k))}
                      className={macroBtnClass}
                      title={b.t}
                    >
                      {b.l}
                    </button>
                  ))}

                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />

                  {/* Honkyoku Techniques, Sustains & Jin Nyodo Annotation */}
                  {(
                    [
                      { k: '当り', l: '当り', t: 'Atari finger accent' },
                      { k: '打ち', l: '打ち', t: 'Uchi finger tap' },
                      { k: 'ユリ', l: 'ユリ', t: 'Yuri head vibrato' },
                      { k: 'コロコロ', l: 'コロ', t: 'Korokoro bamboo warble' },
                      { k: 'コミ吹き', l: 'コミ', t: 'Komi-buki breath pulse' },
                      { k: 'ムラ息', l: 'ムラ息', t: 'Muraiki breathy wind-rush' },
                      { k: '玉音', l: '玉音', t: 'Tamane flutter-tongue' },
                      { k: '長', l: '長', t: isModern ? 'Hold one beat longer: adds -' : 'Extended free-rhythm sustain {長}' },
                      { k: '長長', l: '長長', t: isModern ? 'Hold two beats longer: adds - -' : 'Deep extended sustain {長長}' }
                    ]
                  ).map(tech => (
                    <button
                      key={tech.k}
                      type="button"
                      onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, tech.k))}
                      className={macroBtnClass}
                      title={tech.t}
                    >
                      {tech.l}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '息'))}
                    className={macroBtnClass}
                    title="Attach breath notch (息継ぎ ∨) to note, or insert standalone breath mark"
                  >
                    ∨ 息
                  </button>
                  <button
                    type="button"
                    onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, '{間} '))}
                    className={macroBtnClass}
                    title="Insert Contemplative Silence / Ma (間 〇)"
                  >
                    〇 間
                  </button>
                  <button
                    type="button"
                    onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '"静かに息を澄ませて"'))}
                    className={macroBtnClass}
                    title='Attach a Jin Nyodo verbal performance instruction ("...") to the current note'
                  >
                    「傍注」
                  </button>

                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />

                  <button
                    type="button"
                    onClick={() => setIsShakuhachiRefOpen(true)}
                    className={cn(
                      macroBtnClass,
                      'border-[#E05A2B]/40 text-[#E05A2B] hover:bg-[#E05A2B]/10'
                    )}
                    title="Open visual Shakuhachi Notation Reference (尺八譜図典)"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>尺八譜図典 Reference</span>
                  </button>
                </>
              )}

              {activeMacroTab === 'fingering' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '0'))} className={macroBtnClass} title="Open String 空弦 (Alt+0)">0 空弦</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '一'))} className={macroBtnClass} title="1st Finger 一指 (Alt+1)">一 (1)</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '二'))} className={macroBtnClass} title="2nd Finger 二指 (Alt+2)">二 (2)</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '三'))} className={macroBtnClass} title="3rd Finger 三指 (Alt+3)">三 (3)</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '四'))} className={macroBtnClass} title="4th Finger 四指 (Alt+4)">四 (4)</button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'in'))} className={macroBtnClass} title="Inner String 内弦 (Alt+I)">
                    <span className="text-[#E05A2B] font-bold">内</span> Inner
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'out'))} className={macroBtnClass} title="Outer String 外弦 (Alt+O)">
                    <span className="text-[#E05A2B] font-bold">外</span> Outer
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'shift+'))} className={macroBtnClass} title="Shift Position Up 上换把">↑ 上换把</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'shift-'))} className={macroBtnClass} title="Shift Position Down 下换把">↓ 下换把</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '一把'))} className={macroBtnClass} title="1st Position 一把">一把</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '二把'))} className={macroBtnClass} title="2nd Position 二把">二把</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, '三把'))} className={macroBtnClass} title="3rd Position 三把">三把</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'harm'))} className={macroBtnClass} title="Natural Harmonic 自然泛音">○ 泛音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'aharm'))} className={macroBtnClass} title="Artificial Harmonic 人工泛音">◇ 人工泛</button>
                </>
              )}

              {activeMacroTab === 'ornaments' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'su'))} className={macroBtnClass} title="Upward Slide 上滑音 (Alt+U)">↗ 上滑</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'sd'))} className={macroBtnClass} title="Downward Slide 下滑音 (Alt+D)">↘ 下滑</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'sr'))} className={macroBtnClass} title="Return Slide 回滑音">⌒ 回滑</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'vib'))} className={macroBtnClass} title="Vibrato 揉弦 (Alt+V)">〰 揉弦</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'pvib'))} className={macroBtnClass} title="Press Vibrato 压揉">压 压揉</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'tr'))} className={macroBtnClass} title="Trill 颤音">tr 颤音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'da'))} className={macroBtnClass} title="Mordent 打音">打 打音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'accent'))} className={macroBtnClass} title="Accent 重音">&gt; 重音</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, 'fermata'))} className={macroBtnClass} title="Fermata 延长">𝄐 延长</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertGraceNote(t, f, e, '5'))} className={macroBtnClass} title="Add Grace Note 倚音 before selected note">{isModern ? '{5}' : '^5/'} 倚音</button>
                </>
              )}

              {activeMacroTab === 'rhythm' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroWrapChord(t, f, e))} className={macroBtnClass} title="Wrap selected notes as Chord (or insert sample chord)">
                    <span className="font-mono font-bold text-[#E05A2B]">{isModern ? '[135]' : '<1 3 5>'}</span> Chord
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleSlur(t, f, e))} className={macroBtnClass} title="Wrap / Nest Slur (Alt+S)">
                    <span>⌒</span> Slur ( )
                  </button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroShiftOctave(t, f, e, 1))} className={macroBtnClass} title="Raise Octave Dot (Alt+↑)">
                    <ArrowUp className="w-3 h-3" /> Octave +
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroShiftOctave(t, f, e, -1))} className={macroBtnClass} title="Lower Octave Dot (Alt+↓)">
                    <ArrowDown className="w-3 h-3" /> Octave -
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroAdjustUnderlines(t, f, e, 1))} className={macroBtnClass} title="Add Duration Beam Underline (/ or _, Alt+-)">
                    + Beam (/)
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroAdjustUnderlines(t, f, e, -1))} className={macroBtnClass} title="Remove Duration Beam Underline (Alt+=)">
                    - Beam
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleDot(t, f, e))} className={macroBtnClass} title="Toggle Augmentation Dot (Alt+.)">
                    Dot (.)
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleAccidental(t, f, e, '#'))} className={macroBtnClass} title="Toggle Sharp ♯">♯</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleAccidental(t, f, e, 'b'))} className={macroBtnClass} title="Toggle Flat ♭">♭</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroToggleAccidental(t, f, e, '='))} className={macroBtnClass} title="Toggle Natural ♮">♮</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' -'))} className={macroBtnClass} title="Insert Prolongation Dash">– Dash</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroWrapTriplet(t, f, e))} className={macroBtnClass} title="Wrap Triplet">{isModern ? '(3:' : '3( )'} Triplet</button>
                  <button type="button" onClick={() => onChangeContent(macroTidyFormatting(content))} className={macroBtnClass} title="Auto-tidy barline spacing across score">
                    <Wand2 className="w-3 h-3 text-[#E05A2B]" /> Tidy
                  </button>
                </>
              )}

              {activeMacroTab === 'structure' && (
                <>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' | '))} className={macroBtnClass}>| Bar</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' || '))} className={macroBtnClass}>|| Double</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' |]'))} className={macroBtnClass}>|] End</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' |: '))} className={macroBtnClass} title="Start Repeat Barline">|: Repeat</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' :| '))} className={macroBtnClass} title="End Repeat Barline">:| End Rep</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' :||: '))} className={macroBtnClass} title="Double Repeat Barline (End & Start Repeat)">{isModern ? '::' : ':||:'} Both</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, '[1. '))} className={macroBtnClass} title="1st Ending Volta Bracket">[1.</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, '[2. '))} className={macroBtnClass} title="2nd Ending Volta Bracket">[2.</button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, '[segno] '))} className={macroBtnClass} title="Insert Segno target marker">
                    <span className="font-bold text-[#E05A2B]">S</span> Segno
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, '[coda] '))} className={macroBtnClass} title="Insert Coda section marker">
                    <span className="font-bold text-[#E05A2B]">⊕</span> Coda
                  </button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' [to coda]'))} className={macroBtnClass} title="Jump to Coda on D.C./D.S. pass">To Coda</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' [fine]'))} className={macroBtnClass} title="End of piece on D.C./D.S. pass">Fine</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' [dc al fine]'))} className={macroBtnClass} title="Return to beginning and stop at Fine">D.C. al Fine</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' [ds al coda]'))} className={macroBtnClass} title="Return to Segno, then jump at To Coda">D.S. al Coda</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' [segue]'))} className={macroBtnClass} title="Continue directly into next section">Segue</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, ' [attacca]'))} className={macroBtnClass} title="Proceed without pause">Attacca</button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, '\nS: 新段落\n| '))} className={macroBtnClass}>{isModern ? 'P:' : 'S:'} Section</button>
                  <button type="button" onClick={() => runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, '\nL: '))} className={macroBtnClass}>{isModern ? 'w:' : 'L:'} Lyrics</button>
                  <button type="button" onClick={openTempoMacroDialog} className={macroBtnClass} title="Set BPM & Expression (Ctrl/Cmd+J)">
                    <SlidersHorizontal className="w-3 h-3 text-[#E05A2B]" /> BPM (Ctrl+J)
                  </button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  <button
                    type="button"
                    onClick={() => runEditorMacro((t, f, e) => macroWrapHairpin(t, f, e, 'cresc'))}
                    className={macroBtnClass}
                    title="Wrap selected passage in a Crescendo hairpin <( ... )"
                  >
                    <span className="font-mono font-bold text-[#E05A2B]">&lt;( )</span> 渐强
                  </button>
                  <button
                    type="button"
                    onClick={() => runEditorMacro((t, f, e) => macroWrapHairpin(t, f, e, 'dim'))}
                    className={macroBtnClass}
                    title="Wrap selected passage in a Diminuendo hairpin >( ... )"
                  >
                    <span className="font-mono font-bold text-[#E05A2B]">&gt;( )</span> 渐弱
                  </button>
                  <div className={cn('h-4 w-[1px] mx-0.5', isDark ? 'bg-white/10' : 'bg-neutral-200')} />
                  {(['p', 'mp', 'mf', 'f', 'ff', 'cresc', 'dim', 'rit'] as const).map(dyn => (
                    <button
                      key={dyn}
                      type="button"
                      onClick={() => runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, dyn))}
                      className={cn(macroBtnClass, 'font-serif italic')}
                    >
                      {dyn}
                    </button>
                  ))}
                </>
              )}
            </div>

            {/* CodeMirror 6 Source Editor */}
            <div className="relative w-full">
              <CodeMirror
                ref={editorRef}
                value={content}
                height={effectiveLayout === 'split' ? '560px' : '260px'}
                theme={isDark ? vscodeDark : 'light'}
                extensions={editorExtensions}
                onChange={val => {
                  latestContentRef.current = val;
                  onChangeContent(val);
                }}
                onUpdate={update => {
                  if (update.selectionSet) {
                    const { head, from } = update.state.selection.main;
                    latestCursorRef.current = head;
                    // The end of a selected note may be where the next one starts, so the sheet follows the start.
                    setCursorOffset(from);
                  }
                }}
                className="text-xs sm:text-sm font-mono"
                basicSetup={{
                  lineNumbers: true,
                  foldGutter: false,
                  highlightActiveLine: true,
                  autocompletion: false
                }}
              />
            </div>

            {/* Compact Editor Footer Hints & Engraving Visibility Switches */}
            <div className={cn(
              'px-3 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px]',
              isDark ? 'border-white/[0.06] text-neutral-400 bg-white/[0.02]' : 'border-neutral-100 text-neutral-500 bg-neutral-50/70'
            )}>
              <span>Click any note on the sheet to jump cursor · Ctrl+J for BPM</span>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showMarkings}
                    onChange={e => setShowMarkings(e.target.checked)}
                    className="accent-[#E05A2B] cursor-pointer"
                  />
                  <span>Erhu Marks</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showLyrics}
                    onChange={e => setShowLyrics(e.target.checked)}
                    className="accent-[#E05A2B] cursor-pointer"
                  />
                  <span>Lyrics</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={highlightMarkings}
                    onChange={e => setHighlightMarkings(e.target.checked)}
                    className="accent-[#E05A2B] cursor-pointer"
                  />
                  <span>Vermilion Ink</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Live Engraved MusoJianpu Sheet Pane */}
        <div ref={sheetPaneRef} className={cn(effectiveLayout === 'split' ? 'lg:col-span-7 min-w-0' : 'w-full min-w-0')}>
          {score ? (
          <JianpuSheet
            score={score}
            view={activeInstrument === 'shakuhachi' ? (shakuhachiDisplayMode === 'dual' ? 'jianpu' : 'shakuhachi')
              : !showGuqinViews || guqinDisplayMode === 'dual' ? 'jianpu' : guqinDisplayMode === 'pure-vertical' ? 'jianzi-vertical' : 'jianzi'}
            school={effectiveShakuhachiSchool}
            zoom={zoom}
            paperTheme={paperTheme === 'adaptive' && isDark ? 'adaptive' : 'paper'}
            fingeringStyle={fingeringStyle}
            showMarkings={showMarkings}
            showLyrics={showLyrics}
            highlightMarkings={highlightMarkings}
            activeNoteIds={activeNoteIds}
            selectedOffset={cursorOffset}
            onNoteClick={handleNoteClick}
          />
          ) : (
          <MusoJianpuRenderer
            document={parsedDoc}
            zoom={zoom}
            paperTheme={paperTheme}
            resolvedTheme={resolvedTheme}
            fingeringStyle={fingeringStyle}
            guqinDisplayMode={showGuqinViews ? guqinDisplayMode : 'dual'}
            shakuhachiDisplayMode={showShakuhachiViews ? shakuhachiDisplayMode : 'dual'}
            shakuhachiSchool={effectiveShakuhachiSchool}
            showMarkings={showMarkings}
            showLyrics={showLyrics}
            highlightMarkings={highlightMarkings}
            activeNoteId={activeNoteIds[0]}
            selectedOffset={cursorOffset}
            onNoteClick={handleNoteClick}
          />
          )}
        </div>
      </div>

      {/* Interactive Note Entry Panel docked below the score */}
      {isNoteEntryOpen && (
        <NoteEntryPanel
          format="jianpu"
          content={content}
          jianpuKey={keyInfo.key}
          isFreeMeter={isFreeRhythm}
          onInsertToken={handleJianpuInsertToken}
          onDeleteLastToken={handleJianpuDeleteLastToken}
          onApplyKeyToScore={handleJianpuApplyKey}
          onToggleFreeMeter={handleJianpuToggleFreeMeter}
          onClose={() => setIsNoteEntryOpen(false)}
          className="sticky bottom-2 z-30"
        />
      )}

      {/* Ctrl+J Tempo & Expression Macro Modal */}
      {isTempoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setIsTempoModalOpen(false)}
        >
          <form
            onSubmit={applyTempoMacro}
            onClick={e => e.stopPropagation()}
            className={cn(
              'w-full max-w-sm rounded-2xl border p-5 shadow-2xl',
              isDark ? 'bg-[#181A1F] border-white/[0.12] text-neutral-100' : 'bg-white border-neutral-200 text-neutral-900'
            )}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold">Tempo & Expression Macro</h3>
                <p className="text-xs text-neutral-500">Shortcut: Ctrl+J · Updates tempo and expression</p>
              </div>
              <button
                type="button"
                onClick={() => setIsTempoModalOpen(false)}
                className="p-1 rounded-md text-neutral-400 hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Tempo (BPM)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={24}
                    max={300}
                    value={tempoInputBpm}
                    onChange={e => setTempoInputBpm(e.target.value)}
                    autoFocus
                    className={cn(
                      'w-24 px-3 py-1.5 rounded-lg border text-sm font-mono tabular-nums outline-none focus:border-[#E05A2B]',
                      isDark ? 'bg-white/[0.04] border-white/10 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    )}
                  />
                  <div className="flex flex-wrap gap-1">
                    {[54, 72, 96, 120, 144].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setTempoInputBpm(String(preset))}
                        className={cn(
                          'px-2 py-1 rounded-md text-xs font-mono border cursor-pointer',
                          isDark ? 'border-white/10 hover:bg-white/10' : 'border-neutral-200 hover:bg-neutral-100'
                        )}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Expression Marking</label>
                <input
                  type="text"
                  value={tempoInputExpr}
                  onChange={e => setTempoInputExpr(e.target.value)}
                  placeholder="e.g. 如歌地 Andante / 热烈奔放地 Allegro"
                  className={cn(
                    'w-full px-3 py-1.5 rounded-lg border text-xs outline-none focus:border-[#E05A2B]',
                    isDark ? 'bg-white/[0.04] border-white/10 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  )}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsTempoModalOpen(false)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer',
                  isDark ? 'hover:bg-white/10 text-neutral-300' : 'hover:bg-neutral-100 text-neutral-600'
                )}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#E05A2B] hover:bg-[#c8491c] text-white text-xs font-semibold cursor-pointer"
              >
                Apply Tempo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Guqin Jianzipu Reference Modal (减字谱图典) */}
      <GuqinJianziReferenceModal
        isOpen={isJianziRefOpen}
        onClose={() => setIsJianziRefOpen(false)}
        isDark={isDark}
        onInsertToken={(rawToken, isModifier) => {
          const token = isModern ? rawToken : shortenPinch(rawToken);
          if (!isModifier && guqinDisplayMode !== 'dual') {
            runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, `{${token}} `));
            return;
          }
          const parts = token.split(',').map(p => p.trim()).filter(Boolean);
          runEditorMacro((t, f, e) => {
            let cur = { text: t, selectionStart: f, selectionEnd: e };
            for (const part of parts) {
              cur = macroToggleMarking(cur.text, cur.selectionStart, cur.selectionEnd, part);
            }
            return cur;
          });
        }}
      />

      {/* Interactive Shakuhachi Notation Reference Modal (尺八譜図典) */}
      <ShakuhachiReferenceModal
        isOpen={isShakuhachiRefOpen}
        onClose={() => setIsShakuhachiRefOpen(false)}
        isDark={isDark}
        school={writtenSchool}
        flute={isModern ? parsedDoc.header.fluteKey ?? '' : undefined}
        onInsertToken={(token, isModifier) => {
          if (!isModifier && (shakuhachiDisplayMode !== 'dual' || isFreeRhythm)) {
            runEditorMacro((t, f, e) => macroInsertSnippet(t, f, e, `{${token}} `));
            return;
          }
          runEditorMacro((t, f, e) => macroToggleMarking(t, f, e, token));
        }}
      />
    </div>
  );
}
