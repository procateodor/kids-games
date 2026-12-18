import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useAnimate } from 'motion/react';
import { EASE, SPRING } from '@/design/motion-tokens';
import { audio } from '@/platform/audio/AudioManager';
import { Sticker } from '@/ui/Sticker';
import { MOTIFS } from '@/ui/stickers';
import { Tag } from '@/ui/Tag';
import css from '../Album.module.css';

const v = (n: string) => `var(${n})`;
/** How a sticker hangs on its pin (degrees), fixed per level so it never changes between visits (doc 08 §3.3). */
const tiltOf = (order: number) => (((order * 37) % 13) - 6) * 0.7;

/** The wooden clothespin every place on the line hangs from (palette colours inline; 40 × 56 box). */
export function Pin({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 56" aria-hidden="true" focusable="false">
      <path d="M12 2 h7 v50 a3.5 3.5 0 0 1 -7 0 z" fill={v('--wood-400')} />
      <path d="M21 2 h7 v50 a3.5 3.5 0 0 1 -7 0 z" fill={v('--wood-600')} />
      <path d="M13.5 6 v40" stroke={v('--highlight')} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <rect x="9" y="20" width="22" height="6" rx="3" fill={v('--stone-500')} />
      <rect x="9" y="20" width="22" height="2.4" rx="1.2" fill={v('--stone-300')} />
    </svg>
  );
}

/**
 * A place still waiting for its sticker (D-102, app plan §2 Album): no dashed circle, only the motif's faint shadow on
 * the band and a paper tag with the level number, clipped to the pin (semantic colours, inline).
 */
function Waiting({ sticker, order }: { sticker: string; order: number }) {
  const Motif = MOTIFS[sticker.split('/')[0] ?? ''];
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle cx="50" cy="52" r="46" fill="var(--highlight)" />
      {Motif && <g className={css.ghost} transform="translate(19 17) scale(0.62)"><Motif /></g>}
      <path d="M33 4 h34 a5 5 0 0 1 5 5 v26 l-10 9 h-24 l-10 -9 v-26 a5 5 0 0 1 5 -5 z" fill="var(--surface-card)" stroke="var(--plate-edge)" strokeWidth="1.5" />
      <circle cx="50" cy="12" r="2.6" fill="var(--surface-sunken)" />
      <text x="50" y="35" textAnchor="middle" fill="var(--text-primary)" fontSize="22" fontWeight="800" fontFamily="var(--font-display)">{order}</text>
    </svg>
  );
}

export interface PegProps {
  levelId: string; order: number; title: string; sticker: string; earned: boolean;
  /** Earned since the album was last opened on this device: a „nou!” badge (part of the button's name). */
  fresh?: boolean;
  /** Turned golden by a daily quest's surprise (D-119). */
  golden?: boolean;
  /** Earned since the album was last open; the first five of these drop onto their pin (doc 08 §3.3). */
  dropIndex: number | null;
  open: boolean; reduced: boolean; plateId: string;
  onToggle(levelId: string): void;
}

/**
 * One place on a game's washing line. The button's name is its own (visually hidden) words, not an `aria-label`: the
 * art inside may show a numeral (the number-block motif, the paper tag), and a label that the visible words are not part
 * of fails „label-content-name-mismatch” (WCAG 2.5.3). The sticker hangs from its pin at a fixed tilt; a tap wiggles it
 * and opens the band's plate; a new sticker falls onto its pin and the pin snaps.
 */
export function Peg({ levelId, order, title, sticker, earned, fresh = false, golden = false, dropIndex, open, reduced, plateId, onToggle }: PegProps) {
  const { t } = useTranslation('album');
  const [face, animate] = useAnimate<HTMLSpanElement>();
  const [pin, animatePin] = useAnimate<HTMLSpanElement>();
  const [dropped] = useState(() => earned && dropIndex !== null && dropIndex < 5);
  const delay = (dropIndex ?? 0) * 0.22 + 0.25;
  const tap = () => {
    if (earned) {
      audio.playSfx('sfx.sticker');
      if (!reduced && face.current) void animate(face.current, { rotate: [0, 7, -6, 4, -2, 0] }, { duration: 0.45, ease: 'easeInOut' });
    }
    onToggle(levelId);
  };
  const landed = () => {
    audio.playSfx('sfx.sticker');
    if (pin.current) void animatePin(pin.current, { scaleY: [1, 0.84, 1.04, 1] }, { duration: 0.22, ease: EASE.out });
  };
  const drop = !dropped
    ? { initial: false as const }
    : reduced
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.16, delay } }
      : { initial: { y: '-70%', scale: 1.12, rotate: -10, opacity: 0 }, animate: { y: 0, scale: 1, rotate: 0, opacity: 1 },
          transition: { ...SPRING.pop, delay, opacity: { duration: 0.14, delay } }, onAnimationComplete: landed };
  return (
    <button type="button" className={css.peg} data-testid={`slot-${levelId}`} data-earned={earned} aria-expanded={open}
      aria-controls={plateId} onClick={tap} style={{ '--_tilt': `${tiltOf(order)}deg` } as CSSProperties}>
      <span className="visually-hidden">{earned ? t(golden ? 'golden' : 'earned', { order, title }) : t('free', { order })}</span>
      <span className={css.hang} aria-hidden="true">
        <motion.span ref={face} className={css.face} data-golden={earned && golden ? '' : undefined} {...drop}>
          {earned ? <Sticker id={sticker} size="fill" interactive /> : <Waiting sticker={sticker} order={order} />}
        </motion.span>
      </span>
      <span ref={pin} className={css.pin} aria-hidden="true"><Pin /></span>
      {earned && fresh && <Tag tone="new" variant="solid" size="sm" className={css.fresh}><span data-testid={`fresh-${levelId}`}>{t('fresh')}</span></Tag>}
    </button>
  );
}
