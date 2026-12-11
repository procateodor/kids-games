import type { ReactNode, HTMLAttributes } from 'react';
import clsx from 'clsx';
import css from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  surface?: 'white' | 'warm';
  interactive?: boolean;
  as?: 'div' | 'article' | 'section';
  children: ReactNode;
}

/** White raised surface (doc 12 §A.2). Never a click target itself: use a stretched link inside. */
export function Card({ surface = 'white', interactive, as: Tag = 'div', className, children, ...rest }: CardProps) {
  return (
    <Tag className={clsx(css.card, surface === 'warm' && css.warm, interactive && css.interactive, className)} {...rest}>
      {children}
    </Tag>
  );
}
