/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { render, renderPages, type RenderOptions, type Score } from 'musojianpu';
import { cn } from '../../lib/utils.ts';

const MIN_WIDTH = 360;
const MAX_WIDTH = 920;
/** A4 inside the 12 mm page margins set in index.css. */
const PRINT_WIDTH = 800;
const PRINT_HEIGHT = Math.floor((PRINT_WIDTH * 273) / 186);

/** For the print-ready file, which is put together without a print dialog. */
export const RENDER_PRINT_PAGES = 'musojianpu:render-print-pages';

export interface JianpuSheetProps {
  score: Score;
  /** Guqin 减字 or shakuhachi kana with the jianpu, or alone. */
  view?: RenderOptions['view'];
  /** Whose signs the shakuhachi view uses. */
  school?: RenderOptions['school'];
  zoom?: number;
  paperTheme?: 'paper' | 'adaptive';
  fingeringStyle?: 'chinese' | 'arabic';
  showMarkings?: boolean;
  showLyrics?: boolean;
  highlightMarkings?: boolean;
  /** Notes being played, one for each voice. */
  activeNoteIds?: string[];
  selectedOffset?: number | null;
  onNoteClick?: (range: { startOffset: number; endOffset: number }) => void;
}

/** Engraved sheet for scores in the ABC-like notation. */
export function JianpuSheet({
  score, view = 'jianpu', school, zoom = 1, paperTheme = 'paper', fingeringStyle = 'chinese', showMarkings = true, showLyrics = true,
  highlightMarkings = true, activeNoteIds, selectedOffset, onNoteClick
}: JianpuSheetProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(MAX_WIDTH);
  const isDark = paperTheme === 'adaptive';

  // Lay the music out again for the space available instead of shrinking it.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      if (frame.clientWidth) setWidth(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, frame.clientWidth - 2)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  // The renderer escapes all text, so its output is safe to insert.
  const html = useMemo(() => ({
    __html: render(score, {
      width,
      view,
      school,
      margin: width < 560 ? 24 : 40,
      markingColor: !highlightMarkings ? 'currentColor' : isDark ? '#FF6B3D' : '#C23E1E',
      showMarkings,
      showLyrics,
      fingering: fingeringStyle
    }).replace('<svg ', '<svg style="display:block;width:100%;height:auto" ')
  }), [score, view, school, width, highlightMarkings, isDark, showMarkings, showLyrics, fingeringStyle]);

  // Pages are laid out for paper, not for the window, and only when something is about to be printed.
  const [pages, setPages] = useState<string[]>([]);
  useEffect(() => {
    const prepare = () => flushSync(() => setPages(renderPages(score, {
      width: PRINT_WIDTH,
      pageHeight: PRINT_HEIGHT,
      view,
      school,
      margin: 24,
      color: '#111111',
      markingColor: highlightMarkings ? '#C23E1E' : '#111111',
      showMarkings,
      showLyrics,
      fingering: fingeringStyle
    })));
    const discard = () => setPages([]);
    window.addEventListener('beforeprint', prepare);
    window.addEventListener(RENDER_PRINT_PAGES, prepare);
    window.addEventListener('afterprint', discard);
    return () => {
      window.removeEventListener('beforeprint', prepare);
      window.removeEventListener(RENDER_PRINT_PAGES, prepare);
      window.removeEventListener('afterprint', discard);
    };
  }, [score, view, school, highlightMarkings, showMarkings, showLyrics, fingeringStyle]);

  useEffect(() => {
    let selected: SVGGElement | undefined;
    const events = pageRef.current?.querySelectorAll<SVGGElement>('.mj-event') ?? [];
    for (const g of events) {
      const inside = selectedOffset != null &&
        selectedOffset >= Number(g.dataset.start) && selectedOffset <= Number(g.dataset.end);
      if (inside) selected = g;
    }
    for (const g of events) {
      const isActive = Boolean(activeNoteIds?.includes(g.dataset.id ?? ''));
      g.firstElementChild?.setAttribute('fill', isActive || g === selected ? '#E05A2B' : 'none');
      g.firstElementChild?.setAttribute('fill-opacity', isActive ? '0.35' : '0.16');
    }
  }, [html, activeNoteIds, selectedOffset]);

  const handleClick = (e: React.MouseEvent) => {
    const g = (e.target as Element).closest<SVGGElement>('.mj-event');
    if (g) onNoteClick?.({ startOffset: Number(g.dataset.start), endOffset: Number(g.dataset.end) });
  };

  return (
    <div
      ref={frameRef}
      className="musojianpu-print-sheet w-full overflow-x-auto"
      style={zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: 'top left', width: `${100 / zoom}%` } : undefined}
    >
      <div
        ref={pageRef}
        onClick={handleClick}
        className={cn(
          'musojianpu-screen mx-auto max-w-[920px] rounded-2xl border transition-colors [&_.mj-event]:cursor-pointer',
          isDark ? 'bg-[#17191E] border-white/[0.08] text-neutral-100' : 'bg-[#FFFEFA] border-neutral-200/90 text-[#161616] shadow-sm'
        )}
        dangerouslySetInnerHTML={html}
      />
      {pages.length > 0 && (
        <div className="musojianpu-pages">
          {pages.map((page, i) => <div key={i} className="musojianpu-page" dangerouslySetInnerHTML={{ __html: page }} />)}
        </div>
      )}
    </div>
  );
}
