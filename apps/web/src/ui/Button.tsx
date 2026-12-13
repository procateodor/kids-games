import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import { usePressed } from './usePressed';
import { Badge } from './Badge';
import css from './Button.module.css';

/**
 * `sun` is the landing's main action (D-098 „Intră în poiană”, D-102): the sun-yellow face, its icon in a white disc, a
 * pill, a soft shadow on the sky; icon-only it is a round sun disc (a game tile's play button). `glass` is the frosted
 * control over scenery (header, cap); a `quiet` button inside `[data-on-scene]` turns to the same glass.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'destructive' | 'success' | 'sun' | 'glass';
export type ButtonSize = 'lg' | 'md' | 'sm';
/** Class names of a button, so that a trigger rendered by the primitives library looks the same (doc 12 §A.1). */
export const buttonClass = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md', fullWidth = false) =>
  clsx(css.button, css[variant], css[size], fullWidth && css.full);

const ICON_SIZE: Record<ButtonSize, number> = { lg: 26, md: 22, sm: 18 };

/** The round icon slot (D-109): the glyph centred in a disc the size of S, concentric with the button's round end. */
function Slot({ icon, size }: { icon: IconName; size: ButtonSize }) {
  return <span className={css.slot} data-slot="" aria-hidden="true"><Icon name={icon} size={ICON_SIZE[size]} /></span>;
}

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconEnd?: IconName;
  fullWidth?: boolean;
  /** A count on the top-right corner (Badge): the number of active filters, of new items. */
  badge?: number;
  children: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, iconEnd, fullWidth, badge, className, children, type = 'button', ...rest },
  ref,
) {
  const pressed = usePressed<HTMLButtonElement>();
  return (
    <button ref={ref} type={type} className={clsx(buttonClass(variant, size, fullWidth), icon && css.leading, iconEnd && css.trailing, className)} {...pressed} {...rest}>
      {icon && <Slot icon={icon} size={size} />}
      <span>{children}</span>
      {iconEnd && <Slot icon={iconEnd} size={size} />}
      {badge ? <Badge count={badge} className={css.badge} /> : null}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  variant?: ButtonVariant;
  /** lg 72 px, md 56 px (72 in classroom mode), sm 44 px (56 in classroom mode: a sheet's Close); `xl` 64 px is the round sun play disc of a tile. */
  size?: 'xl' | 'lg' | 'md' | 'sm';
  'aria-label': string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, variant = 'quiet', size = 'md', className, type = 'button', ...rest },
  ref,
) {
  const pressed = usePressed<HTMLButtonElement>();
  return (
    <button
      ref={ref} type={type}
      className={clsx(css.button, css[variant], css.iconOnly, size === 'lg' ? css.iconLg : size === 'xl' ? css.iconXl : size === 'sm' ? css.iconSm : css.iconMd, className)}
      {...pressed} {...rest}
    >
      <Icon name={icon} size={size === 'sm' ? 20 : size === 'md' ? 24 : size === 'xl' ? 28 : 32} />
    </button>
  );
});

export interface ButtonLinkProps extends Omit<LinkProps, 'children' | 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconEnd?: IconName;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
}

/** A link that looks like a Button (same variants, sizes and icons): navigation is a link, never a button. */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant = 'primary', size = 'md', icon, iconEnd, fullWidth, className, children, ...rest },
  ref,
) {
  return (
    <Link ref={ref} className={clsx(buttonClass(variant, size, fullWidth), icon && css.leading, iconEnd && css.trailing, className)} {...rest}>
      {icon && <Slot icon={icon} size={size} />}
      <span>{children}</span>
      {iconEnd && <Slot icon={iconEnd} size={size} />}
    </Link>
  );
});
