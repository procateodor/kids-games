import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useAnimate } from 'motion/react';
import { EASE, SPRING } from '@/design/motion-tokens';
import { audio } from '@/platform/audio/AudioManager';
import { Sticker } from './Sticker';
import { Button } from './Button';
import css from './StickerSlot.module.css';

export interface StickerSlotProps {
  levelId: string; order: number; title: string; sticker: string;
  earned: boolean;
  /** Earned since the album was last open; the first five of these drop in (doc 08 §3.3). */
  dropIndex: number | null;
  open: boolean;
  reduced: boolean;
  onToggle(levelId: string): void;
  onPlay(levelId: string): void;
}

/** Resting tilt of a slot's sticker, fixed per level so it never changes between visits (doc 08 §3.3). */
export const tiltOf = (order: number) => ((order * 37) % 13) - 6;

/**
 * One place in the album (doc 12 §B.9): the earned sticker, tilted, or a dashed circle with the level number. A tap
 * wiggles an earned sticker and opens a plate under the slot with one button to play the level.
 */
export function StickerSlot({ levelId, order, title, sticker, earned, dropIndex, open, reduced, onToggle, onPlay }: StickerSlotProps) {
  const { t } = useTranslation('album');
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const [slot, animateSlot] = useAnimate<HTMLButtonElement>();
  const tilt = tiltOf(order);
  const [dropped] = useState(() => dropIndex !== null && dropIndex < 5);
  const tap = () => {
    if (earned) {
      audio.playSfx('sfx.sticker');
      if (!reduced && scope.current) void animate(scope.current, { rotate: [tilt, tilt + 8, tilt - 8, tilt + 8, tilt - 8, tilt] }, { duration: 0.3, ease: 'easeInOut' });
    }
    onToggle(levelId);
  };
  const landed = () => {
    audio.playSfx('sfx.sticker');
    if (slot.current) void animateSlot(slot.current, { scale: [1, 0.96, 1] }, { duration: 0.12, ease: EASE.out });
  };
  const drop = dropped && !reduced
    ? { initial: { y: -40, scale: 1.4, rotate: -12, opacity: 0 }, animate: { y: 0, scale: 1, rotate: tilt, opacity: 1 },
        transition: { ...SPRING.pop, delay: (dropIndex ?? 0) * 0.18, opacity: { duration: 0.12, delay: (dropIndex ?? 0) * 0.18 } }, onAnimationComplete: landed }
    : dropped
      ? { initial: { opacity: 0, rotate: tilt }, animate: { opacity: 1, rotate: tilt }, transition: { duration: 0.16, delay: (dropIndex ?? 0) * 0.18 } }
      : { initial: false as const, animate: { rotate: tilt } };
  return (
    <div className={css.wrap}>
      <button ref={slot} type="button" className={css.slot} data-earned={earned} data-testid={`slot-${levelId}`} aria-expanded={open}
        aria-controls={`plate-${levelId}`} aria-label={earned ? t('earned', { order, title }) : t('free', { order })} onClick={tap}>
        {earned
          ? <motion.span ref={scope} className={css.sticker} {...drop}><Sticker id={sticker} size="fill" /></motion.span>
          : <span className={css.free} aria-hidden="true">{order}</span>}
      </button>
      <div id={`plate-${levelId}`} aria-live="polite" className={css.plateHost}>
        {open && (
          <div className={css.plate} data-testid={`plate-${levelId}`}>
            <p>{earned ? t('plate', { order, title }) : t('plateFree', { order })}</p>
            <Button size="sm" variant={earned ? 'quiet' : 'primary'} icon="play" onClick={() => onPlay(levelId)}>{earned ? t('again') : t('play')}</Button>
          </div>
        )}
      </div>
    </div>
  );
}
