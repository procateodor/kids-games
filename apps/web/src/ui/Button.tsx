import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import { usePressed } from './usePressed';
import css from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'destructive' | 'success';
export type ButtonSize = 'lg' | 'md' | 'sm';

/** Class names of a button, so that a trigger rendered by the primitives library looks the same (doc 12 §A.1). */
export const buttonClass = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md', fullWidth = false) =>
  clsx(css.button, css[variant], css[size], fullWidth && css.full);

const ICON_SIZE: Record<ButtonSize, number> = { lg: 26, md: 22, sm: 18 };

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconEnd?: IconName;
  fullWidth?: boolean;
  children: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, iconEnd, fullWidth, className, children, type = 'button', ...rest },
  ref,
) {
  const pressed = usePressed<HTMLButtonElement>();
  return (
    <button ref={ref} type={type} className={clsx(buttonClass(variant, size, fullWidth), className)} {...pressed} {...rest}>
      {icon && <Icon name={icon} size={ICON_SIZE[size]} />}
      <span>{children}</span>
      {iconEnd && <Icon name={iconEnd} size={ICON_SIZE[size]} />}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  variant?: ButtonVariant;
  size?: 'lg' | 'md';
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
      className={clsx(css.button, css[variant], css.iconOnly, size === 'lg' ? css.iconLg : css.iconMd, className)}
      {...pressed} {...rest}
    >
      <Icon name={icon} size={size === 'lg' ? 36 : 28} />
    </button>
  );
});
