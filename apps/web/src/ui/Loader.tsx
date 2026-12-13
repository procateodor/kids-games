import { useEffect, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import glass from './scenery/glass.module.css';
import css from './Loader.module.css';

/**
 * Shown only after 300 ms, so cached loads never flash (doc 12 §B.12). `art` is the hopping mascot.
 * `variant`: `paper` (default) on a page, three dots and the words in a white pill; `glass` over a scene (Play's level
 * loading over its backdrop), the friend hopping over a frosted pill of words, no dots.
 */
export function Loader({ text, art, delayMs = 300, variant = 'paper' }: { text: string; art?: ReactNode; delayMs?: number; variant?: 'paper' | 'glass' }) {
  const [visible, setVisible] = useState(delayMs === 0);
  useEffect(() => {
    if (delayMs === 0) return;
    const id = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(id);
  }, [delayMs]);
  if (!visible) return null;
  if (variant === 'glass') {
    return (
      <div className={clsx(css.loader, css.glass)} role="status">
        {art && <span className={css.hop} aria-hidden="true">{art}</span>}
        <span className={clsx(css.pill, glass.glass)}>{text}</span>
      </div>
    );
  }
  return (
    <div className={css.loader} role="status">
      {art && <div className={css.art} aria-hidden="true">{art}</div>}
      <div className={css.dots} aria-hidden="true"><span /><span /><span /></div>
      <p className={css.text}>{text}</p>
    </div>
  );
}
