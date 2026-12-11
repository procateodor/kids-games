import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import type { IconName } from '@/ui/icons/Icon';
import { Icon } from '@/ui/icons/Icon';
import { StageButton } from '../hud/StageButton';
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
}

/** Two child buttons, each an icon and a word; it never leaves by itself and nothing counts down (doc 12 §C.9). */
export function SuccessOverlay(p: SuccessOverlayProps) {
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => { primary.current?.focus(); }, []);
  const sticker = (id: string, size: number) => p.renderSticker?.(id, size) ?? <span className={css.star} style={{ width: size, height: size }}><Icon name="star" size={size * 0.5} /></span>;
  return (
    <div className={css.scrim} role="dialog" aria-modal="true" aria-labelledby="success-title" data-testid="success-overlay" data-variant={p.variant}>
      <motion.div className={css.panel} initial={{ opacity: 0, scale: 0.8, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
        <h2 id="success-title" className={css.title} style={{ fontSize: p.variant === 'band' || p.variant === 'game' ? 64 : 88 }}>{p.title}</h2>
        <div className={css.sticker}>
          {p.bandStickers?.length
            ? <div className={css.row}>{p.bandStickers.map((s, i) => <span key={i}>{sticker(s, 72)}</span>)}</div>
            : p.sticker && (
              <motion.div initial={p.variant === 'level' ? { scale: 0.3, rotate: -30, opacity: 0 } : { opacity: 0 }}
                animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ delay: 0.25, duration: 0.52, ease: [0.22, 1, 0.36, 1] }}>
                {sticker(p.sticker, p.variant === 'level' ? 160 : 120)}
              </motion.div>
            )}
        </div>
        <p className={css.caption}>{p.caption}</p>
      </motion.div>
      <StageButton rect={{ x: 420, y: 608, w: 240, h: 112 }} variant="quiet" icon={p.secondary.icon} iconSize={40}
        label={p.secondary.label} onTap={p.secondary.onSelect} data-testid="success-secondary" className={css.button} />
      <StageButton ref={primary} rect={{ x: 720, y: 600, w: 360, h: 120 }} variant="violet" icon={p.primary.icon} iconSize={48} iconEnd
        label={p.primary.label} onTap={p.primary.onSelect} data-testid="success-primary" className={css.primaryButton} />
    </div>
  );
}
