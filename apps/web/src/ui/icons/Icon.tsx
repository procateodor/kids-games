import { ICONS, type IconName } from './paths';
import css from './Icon.module.css';

export interface IconProps { name: IconName; size?: number; title?: string; className?: string }

/** `aria-hidden` unless a title is given (doc 12 §A.6). */
export function Icon({ name, size = 24, title, className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size} className={className ? `${css.icon} ${className}` : css.icon}
      aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} aria-label={title} focusable="false"
      data-icon={name}
    >
      {ICONS[name]}
    </svg>
  );
}
export type { IconName };
