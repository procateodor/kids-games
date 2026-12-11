import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/ui/icons/Icon';
import { useTap } from '../input/useTap';
import css from './InstructionBanner.module.css';

export type BannerMode = 'instruction' | 'hint' | 'retry' | 'notice';

/** One line that says what to do, with the speaking indicator; a tap replays the instruction (doc 12 §C.5). */
export function InstructionBanner({ mode, text, speaking, voiceOn, onReplay }: {
  mode: BannerMode; text: string; speaking: boolean; voiceOn: boolean; onReplay(): void;
}) {
  const { t } = useTranslation('game');
  const tap = useTap(onReplay);
  const textRef = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(44);
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.fontSize = '44px';
    setSize(el.scrollWidth > el.clientWidth ? 36 : 44);
  }, [text]);
  return (
    <button type="button" className={css.banner} data-mode={mode} data-testid="instruction-banner" {...tap}
      aria-label={t('banner.replay', { text })}>
      <span className={css.disc} data-speaking={speaking || undefined} aria-hidden="true">
        {voiceOn ? <span className={css.bars}><span /><span /><span /></span> : <Icon name="sound-off" size={32} />}
      </span>
      <span ref={textRef} key={text} className={css.text} style={{ fontSize: size }}>{text}</span>
    </button>
  );
}
