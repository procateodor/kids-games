import { useEffect, useState, type ReactNode } from 'react';
import css from './Loader.module.css';

/** Shown only after 300 ms, so cached loads never flash (doc 12 §B.12). `art` is the hopping mascot. */
export function Loader({ text, art, delayMs = 300 }: { text: string; art?: ReactNode; delayMs?: number }) {
  const [visible, setVisible] = useState(delayMs === 0);
  useEffect(() => {
    if (delayMs === 0) return;
    const id = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(id);
  }, [delayMs]);
  if (!visible) return null;
  return (
    <div className={css.loader} role="status">
      {art && <div className={css.art} aria-hidden="true">{art}</div>}
      <div className={css.dots} aria-hidden="true"><span /><span /><span /></div>
      <p className={css.text}>{text}</p>
    </div>
  );
}
