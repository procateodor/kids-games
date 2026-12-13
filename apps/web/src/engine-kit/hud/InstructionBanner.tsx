import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { Icon } from '@/ui/icons/Icon';
import { mascotHeadOf } from '@/ui/scenery/MascotHead';
import { MascotDisc } from '@/ui/MascotDisc';
import glass from '@/ui/scenery/glass.module.css';
import { useTap } from '../input/useTap';
import css from './InstructionBanner.module.css';

export type BannerMode = 'instruction' | 'hint' | 'retry' | 'notice';

/** Where the mouth is on MascotHead's 48 × 48 box, for the talking frame. */
const MOUTH = { tup: 36.2, martinel: 34.4, ilinca: 36.6 } as const;

/**
 * One line that says what to do, on a glass plate over the sky (D-102). The speaker is the mascot (games design P2):
 * its head, whose mouth opens and closes in two frames while a line plays; a tap replays the instruction
 * (doc 12 §C.5). `compact` (phones in landscape, chrome.ts) allows two lines. A line too long for its place is drawn a
 * little smaller, never under `minPx` (16 CSS px by default: the words are for children of 3–6 and their adults).
 */
export function InstructionBanner({ mode, text, speaking, voiceOn, onReplay, mascot, fontPx = 44, minPx = 16, compact = false }: {
  mode: BannerMode; text: string; speaking: boolean; voiceOn: boolean; onReplay(): void;
  mascot?: string; fontPx?: number; minPx?: number; compact?: boolean;
}) {
  const { t } = useTranslation('game');
  const tap = useTap(onReplay);
  const textRef = useRef<HTMLSpanElement>(null);
  // Measured at full size, then the final size is written directly (no state: two overflowing lines in a row would
  // leave the size unchanged, React would skip the render, and the second line stayed at full size, cut off).
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.fontSize = `${fontPx}px`;
    const over = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    el.style.fontSize = `${Math.round(Math.max(Math.min(minPx, fontPx), fontPx * (over ? 0.82 : 1)))}px`;
  }, [text, fontPx, minPx, compact]);
  const who = mascotHeadOf(mascot);
  return (
    <button type="button" className={clsx(css.banner, glass.glass, glass.plate)} data-mode={mode} data-testid="instruction-banner" {...tap}
      aria-label={t('banner.replay', { text })}>
      <MascotDisc who={who} size="fill" clip={false} className={css.head} data-speaking={(speaking && voiceOn) || undefined}>
        <svg viewBox="0 0 48 48" className={css.mouth}>
          <ellipse cx="24" cy={MOUTH[who] + 0.6} rx="3" ry="2.6" fill="var(--ink-900)" />
          <ellipse cx="24" cy={MOUTH[who] + 1.8} rx="1.8" ry="1" fill="var(--blush)" />
        </svg>
        {!voiceOn && <span className={css.muted}><Icon name="sound-off" size={16} /></span>}
      </MascotDisc>
      <span ref={textRef} key={text} className={css.text} data-truncate="">{text}</span>
    </button>
  );
}
