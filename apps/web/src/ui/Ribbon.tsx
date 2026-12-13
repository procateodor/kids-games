import type { ReactNode } from 'react';
import clsx from 'clsx';
import css from './Ribbon.module.css';

/**
 * A small violet tag on a corner of a tile or sticker („Nou”, „nou!”): it never moves and takes no taps. The caller
 * places it (`className` with position and offsets); it is decoration next to the item's own name.
 */
export function Ribbon({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={clsx(css.ribbon, className)}>{children}</span>;
}
