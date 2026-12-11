import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { IconName } from '@/ui/icons/Icon';
import { Icon } from '@/ui/icons/Icon';
import { EASE, SPRING } from '@/design/motion-tokens';
import { StageButton } from '../hud/StageButton';
import { useAnchorRect } from '../anchors/AnchorRegistry';
import css from './SuccessOverlay.module.css';

export interface OverlayAction { label: string; icon: IconName; onSelect(): void }
export interface SuccessOverlayProps {
  variant: 'level' | 'level-replay' | 'band' | 'game';
  title: string; caption: string;
  sticker?: string;
  /** The sticker art; the Sticker component arrives in Phase 10 (doc 03 §10). */
  renderSticker?(id: string, size: number): React.ReactNode;
  bandStickers?: string[];
  primary: OverlayAction; secondary: OverlayAction;
  /** Reduced motion: everything fades in (160) and out (120), in place (doc 08 §9.2). */
  reduced?: boolean;
  /** Called when the first-time sticker lands, for `sfx.sticker`. */
  onStickerLanded?(): void;
}

/** Where the sticker lands, in stage units: the centre of the panel's sticker slot (doc 08 §6). */
const LAND = { x: 800, y: 400 };
const SPARKS = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

/**
 * The success overlay and its timeline (doc 08 §6), from the moment it appears (T): panel at T, sticker at T + 250,
 * caption at T + 700, primary button at T + 800 (focus moves to it), „Din nou” at T + 880. Two child buttons, each an
 * icon and a word; it never leaves by itself and nothing counts down (doc 12 §C.9).
 */
export function SuccessOverlay(p: SuccessOverlayProps) {
  const primary = useRef<HTMLButtonElement>(null);
  const [closing, setClosing] = useState(false);
  const [flying, setFlying] = useState(false);
  const [landed, setLanded] = useState(false);
  const mascot = useAnchorRect(p.variant === 'level' && !p.reduced ? 'mascot' : null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const reduced = !!p.reduced;
  const fly = p.variant === 'level' && !reduced;

  useEffect(() => {
    const timers = [
      setTimeout(() => setFlying(true), 250),
      setTimeout(() => primary.current?.focus(), 800),
    ];
    if (fly) timers.push(setTimeout(() => { setLanded(true); p.onStickerLanded?.(); }, 250 + 520));
    return () => timers.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (flying && !from.current) from.current = mascot ? { x: mascot.x + mascot.width / 2, y: mascot.y + mascot.height / 3 } : { x: 300, y: 600 };
  const dx = (from.current?.x ?? LAND.x) - LAND.x;
  const dy = (from.current?.y ?? LAND.y) - LAND.y;

  /** Closing: panel fades and shrinks (140 `EASE.in`), the scrim follows (160); then the action runs. */
  const leave = (a: OverlayAction) => () => {
    if (closing) return;
    setClosing(true);
    setTimeout(a.onSelect, reduced ? 120 : 160);
  };

  const sticker = (id: string, size: number) => p.renderSticker?.(id, size) ?? <span className={css.star} style={{ width: size, height: size }}><Icon name="star" size={size * 0.5} /></span>;
  const fadeIn = { duration: 0.16, ease: 'linear' as const };
  const panelIn = reduced ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: fadeIn }
    : { initial: { opacity: 0, scale: 0.8, y: 40 }, animate: { opacity: 1, scale: 1, y: 0 }, transition: SPRING.pop };
  const panelOut = reduced ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, scale: 0.96, transition: { duration: 0.14, ease: EASE.in } };

  return (
    <div className={css.scrim} role="dialog" aria-modal="true" aria-labelledby="success-title" data-testid="success-overlay" data-variant={p.variant}
      data-closing={closing || undefined} data-reduced={reduced || undefined}>
      <motion.div className={css.panel} {...panelIn} {...(closing ? { animate: panelOut } : {})}>
        <h2 id="success-title" className={css.title} style={{ fontSize: p.variant === 'band' || p.variant === 'game' ? 64 : 88 }}>{p.title}</h2>
        <div className={css.sticker}>
          {p.bandStickers?.length
            ? <div className={css.row}>{p.bandStickers.map((s, i) => (
                <motion.span key={i} initial={reduced ? { opacity: 0 } : { scale: 0 }} animate={reduced ? { opacity: 1 } : { scale: 1 }}
                  transition={reduced ? { ...fadeIn, delay: 0.25 } : { ...SPRING.pop, delay: 0.25 + i * 0.12 }}>{sticker(s, 72)}</motion.span>
              ))}</div>
            : p.sticker && flying && (
              fly ? (
                <motion.div data-testid="success-sticker"
                  initial={{ x: dx, y: dy, scale: 0.3, rotate: -30 }}
                  animate={{ x: [dx, dx / 2, 0, 0], y: [dy, Math.min(dy, 0) / 2 - 120, 0, 0], scale: [0.3, 0.8, 1.15, 1], rotate: [-30, -14, -6, -6] }}
                  transition={{ duration: 0.68, times: [0, 0.38, 0.765, 1], ease: [EASE.out, EASE.out, 'easeOut'] }}>
                  {sticker(p.sticker, 160)}
                  {landed && SPARKS.map((a, i) => (
                    <motion.span key={i} className={css.spark} aria-hidden="true" initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                      animate={{ x: Math.cos(a) * 120, y: Math.sin(a) * 120, scale: 0, opacity: 0 }} transition={{ duration: 0.5, ease: EASE.out }} />
                  ))}
                </motion.div>
              ) : (
                <motion.div data-testid="success-sticker" initial={{ opacity: 0, rotate: -6 }} animate={{ opacity: 1, rotate: -6 }} transition={{ duration: reduced ? 0.16 : 0.2 }}>
                  {sticker(p.sticker, p.variant === 'level' ? 160 : 120)}
                </motion.div>
              )
            )}
        </div>
        <motion.p className={css.caption} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0.16 : 0.2, delay: 0.7 }}>{p.caption}</motion.p>
      </motion.div>
      <StageButton target="primary" rect={{ x: 420, y: 608, w: 240, h: 112 }} variant="quiet" icon={p.secondary.icon} iconSize={40}
        label={p.secondary.label} onTap={leave(p.secondary)} data-testid="success-secondary" className={css.button} />
      <StageButton ref={primary} target="primary" rect={{ x: 720, y: 600, w: 360, h: 120 }} variant="violet" icon={p.primary.icon} iconSize={48} iconEnd
        label={p.primary.label} onTap={leave(p.primary)} data-testid="success-primary" className={css.primaryButton} />
    </div>
  );
}
