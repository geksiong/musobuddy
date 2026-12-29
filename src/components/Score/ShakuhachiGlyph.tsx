/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Fingering charts and pitch-bend signs for the shakuhachi reference window.
 */

import React from 'react';
import { ShakuhachiBendType } from '../../lib/musojianpu/types.ts';
import { HoleState } from '../../lib/musojianpu/shakuhachi.ts';
import { cn } from '../../lib/utils.ts';

export const SHAKUHACHI_SERIF_FONT =
  '"Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif SC", "Songti SC", serif';

/**
 * Compact 5-hole Shakuhachi vertical fingering chart SVG.
 * Holes order: [thumb5 (back), hole4, hole3, hole2, hole1 (bottom)].
 */
export function ShakuhachiHoleDiagram({
  holes,
  size = 'md',
  className
}: {
  holes: [HoleState, HoleState, HoleState, HoleState, HoleState];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const dims =
    size === 'sm'
      ? { w: 18, h: 42, r: 2.6 }
      : size === 'lg'
        ? { w: 28, h: 68, r: 4.2 }
        : { w: 22, h: 52, r: 3.3 };

  // Y positions inside 24x64 viewBox: thumb (back) at top-right, holes 4..1 centered down the front
  const positions = [
    { cx: 16.5, cy: 8.5, isThumb: true },
    { cx: 10.5, cy: 20.5, isThumb: false },
    { cx: 10.5, cy: 32.5, isThumb: false },
    { cx: 10.5, cy: 44.5, isThumb: false },
    { cx: 10.5, cy: 56.5, isThumb: false }
  ];

  return (
    <svg
      viewBox="0 0 24 64"
      width={dims.w}
      height={dims.h}
      className={cn('inline-block shrink-0', className)}
      aria-hidden="true"
    >
      {/* Subtle bamboo vertical spine */}
      <line x1="10.5" y1="4" x2="10.5" y2="61" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" />
      {/* Small divider tick separating back thumb hole (5) from front holes (4-1) */}
      <line x1="5" y1="14.5" x2="19.5" y2="14.5" stroke="currentColor" strokeOpacity="0.24" strokeWidth="0.9" strokeDasharray="1.8 1.5" />

      {holes.map((state, idx) => {
        const pos = positions[idx];
        const r = pos.isThumb ? 3.4 : 3.9;
        if (state === 'closed') {
          return (
            <circle
              key={idx}
              cx={pos.cx}
              cy={pos.cy}
              r={r}
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          );
        }
        if (state === 'half') {
          return (
            <g key={idx}>
              <circle cx={pos.cx} cy={pos.cy} r={r} fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path
                d={`M ${pos.cx - r} ${pos.cy} A ${r} ${r} 0 0 1 ${pos.cx + r} ${pos.cy} Z`}
                fill="currentColor"
              />
            </g>
          );
        }
        return (
          <circle
            key={idx}
            cx={pos.cx}
            cy={pos.cy}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          />
        );
      })}
    </svg>
  );
}

/**
 * Miniature SVG pitch-bend glyph used in Dual Horizontal mode and Reference cards.
 */
export function ShakuhachiBendIcon({
  type,
  className
}: {
  type: ShakuhachiBendType;
  className?: string;
}) {
  switch (type) {
    case 'nayashi': // 萎し: curved bloom from meri (low) into pitch
      return (
        <svg viewBox="0 0 14 14" className={cn('w-3 h-3 inline-block shrink-0', className)} aria-label="萎し Nayashi">
          <path d="M2.5 11.5C2.5 6.5 6.5 3.5 11.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="11.2" cy="2.6" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'suri-up': // 擦り上げ
      return (
        <svg viewBox="0 0 14 14" className={cn('w-3 h-3 inline-block shrink-0', className)} aria-label="擦り上げ Suri-age">
          <path d="M2 11.5Q7 9.5 11.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.2 2.4H11.8V6" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'suri-down': // 擦り下げ
      return (
        <svg viewBox="0 0 14 14" className={cn('w-3 h-3 inline-block shrink-0', className)} aria-label="擦り下げ Suri-sage">
          <path d="M2 2.5Q7 4.5 11.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.2 11.6H11.8V8" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'merikomi': // メリ込み: steady then dip down
      return (
        <svg viewBox="0 0 14 14" className={cn('w-3 h-3 inline-block shrink-0', className)} aria-label="メリ込み Merikomi">
          <path d="M2 4.5H7.5Q10.5 4.5 11.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
        </svg>
      );
    case 'sori': // 反り: scoop up then settle
      return (
        <svg viewBox="0 0 16 12" className={cn('w-3.5 h-2.5 inline-block shrink-0', className)} aria-label="反り Sori">
          <path d="M1.5 9Q8 1.5 14.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'otoshi': // 落とし: Jin Nyodo sharp drop-off angle
      return (
        <svg viewBox="0 0 14 14" className={cn('w-3 h-3 inline-block shrink-0', className)} aria-label="落とし Otoshi">
          <path d="M2.5 3H8.5L11.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
