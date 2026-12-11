import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from '@/ui/icons/Icon';
import { useTap } from '../input/useTap';
import { useAnchor } from '../anchors/AnchorRegistry';
import css from './StageButton.module.css';

export interface StageButtonProps {
  rect: { x: number; y: number; w: number; h: number };
  variant?: 'quiet' | 'sun' | 'violet' | 'success';
  icon?: IconName;
  iconSize?: number;
  iconEnd?: boolean;
  label?: ReactNode;
  ariaLabel?: string;
  pressed?: boolean;
  disabled?: boolean;
  anchor?: string;
  className?: string;
  style?: CSSProperties;
  onTap(): void;
  'data-testid'?: string;
}

/** A pressable on the stage, sized in stage units; taps follow the kit's pointer policy (doc 05 §8.2).
 *  Disabled is `aria-disabled`, never the native attribute, so keyboard focus survives a busy queue. */
export const StageButton = forwardRef<HTMLButtonElement, StageButtonProps>(function StageButton(
  { rect, variant = 'quiet', icon, iconSize, iconEnd, label, ariaLabel, pressed, disabled, anchor, className, style, onTap, ...rest }, ref,
) {
  const tap = useTap(onTap, { disabled });
  const anchorRef = useAnchor(anchor);
  const iconEl = icon && <Icon name={icon} size={iconSize ?? Math.round(Math.min(rect.w, rect.h) * 0.5)} />;
  return (
    <button type="button" ref={(el) => { anchorRef(el); if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={clsx(css.button, css[variant], className)} aria-disabled={disabled || undefined} aria-label={ariaLabel} aria-pressed={pressed}
      data-testid={rest['data-testid']}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, ...style }} {...tap}>
      {!iconEnd && iconEl}{label && <span className={css.label}>{label}</span>}{iconEnd && iconEl}
    </button>
  );
});
