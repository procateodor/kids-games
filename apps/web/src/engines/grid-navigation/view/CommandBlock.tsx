import type { Command } from '../logic/types';
import css from './CommandBlock.module.css';

const ROT = { right: 0, down: 90, left: 180, up: 270 } as const;

/** One direction command: face in the direction colour, a white arrow, an optional „×n” badge (doc 06 §5.3). */
export function CommandArt({ command, size, mark }: { command: Command; size: 128 | 96; mark?: 'active' | 'failed' | null }) {
  const s = size / 128;
  return (
    <span className={css.block} data-dir={command.dir} data-mark={mark ?? undefined} style={{ width: size, height: size, borderRadius: size === 128 ? 28 : 22 }}>
      <svg viewBox="0 0 128 128" width={size} height={size} aria-hidden="true">
        <g transform={`rotate(${ROT[command.dir]} 64 64)`}>
          <path d="M32 64h48" stroke="var(--white)" strokeWidth="20" strokeLinecap="round" />
          <path d="M70 36l28 28-28 28z" fill="var(--white)" stroke="var(--white)" strokeWidth="8" strokeLinejoin="round" />
        </g>
      </svg>
      {command.times > 1 && <span className={css.badge} style={{ width: 52 * s, height: 52 * s, fontSize: 36 * s }}>×{command.times}</span>}
      {mark === 'failed' && <span className={css.bump} aria-hidden="true">!</span>}
    </span>
  );
}
