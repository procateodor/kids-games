import type { LevelNodeProps } from './LevelNode';
import { LevelNode } from './LevelNode';
import css from './LevelPath.module.css';

/** A band's levels on a dotted trail (doc 04 §4.1). Arrow keys move along the path; Enter launches. */
export function LevelPath({ levels, label }: { levels: LevelNodeProps[]; label: string }) {
  const move = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    const list = e.currentTarget.closest('ol');
    if (!list) return;
    const buttons = [...list.querySelectorAll<HTMLButtonElement>('button')];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    buttons[Math.max(0, Math.min(buttons.length - 1, i + d))]?.focus();
  };
  return (
    <ol className={css.path} aria-label={label}>
      {levels.map((l) => <li key={l.levelId} className={css.item}><LevelNode {...l} showTitle onKeyDown={move} /></li>)}
    </ol>
  );
}
