import type { CSSProperties, ReactNode, HTMLAttributes } from 'react';
import clsx from 'clsx';
import glass from './scenery/glass.module.css';
import css from './Card.module.css';

export type CardMaterial = 'slab' | 'paper' | 'glass';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /**
   * The three materials (D-102): `paper` (default) is teacher and adult content, `surface-card` with a soft shadow;
   * `slab` is a child's main choice, the landing's game tile: a painted face (`face`, a palette variable such as
   * '--grass-400') with an 8 px darker edge (`edge`) and the tile shadow; `glass` is frosted, only on a scene.
   */
  material?: CardMaterial;
  /** Slab only: palette variable names of the painted face and its edge. Default: the page's card colours. */
  face?: string;
  edge?: string;
  /** Paper only: the warm raised surface instead of white. */
  surface?: 'white' | 'warm';
  /**
   * Lifts when pointed at (320 ms, no overshoot); a slab also sinks onto its edge when pressed, paper has no edge
   * (D-105). Give it a stretched link inside.
   */
  interactive?: boolean;
  as?: 'div' | 'article' | 'section' | 'li';
  children: ReactNode;
}

/** A raised surface (doc 12 §A.2). Never a click target itself: use a stretched link inside. */
export function Card({ material = 'paper', face, edge, surface = 'white', interactive, as: Tag = 'div', className, style, children, ...rest }: CardProps) {
  const paint = material === 'slab' && (face || edge)
    ? { ...(face ? { '--_face': `var(${face})` } : null), ...(edge ? { '--_edge': `var(${edge})` } : null), ...style } as CSSProperties
    : style;
  return (
    <Tag className={clsx(css.card, css[material], material === 'glass' && [glass.glass, glass.plate], material === 'paper' && surface === 'warm' && css.warm, interactive && css.interactive, className)}
      style={paint} {...rest}>
      {children}
    </Tag>
  );
}
