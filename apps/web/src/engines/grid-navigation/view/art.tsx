import type { BlockedKind } from '../logic/types';

/** Tile, obstacles and goals, constructed from doc 06 §7 (units relative to a cell of size c = 100 in the viewBox). */
export function TileArt({ alt }: { alt: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <rect x="2" y="10" width="96" height="88" rx="16" fill="var(--grass-700)" />
      <rect x="2" y="2" width="96" height="88" rx="16" fill={alt ? 'var(--grass-300)' : 'var(--grass-400)'} />
    </svg>
  );
}

export function ObstacleArt({ kind }: { kind: BlockedKind }) {
  if (kind === 'void') return null;
  if (kind === 'pond')
    return (
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        <path d="M12 50c0-24 18-40 40-40s38 14 38 38-16 42-40 42S12 74 12 50z" fill="var(--water-400)" stroke="var(--water-600)" strokeWidth="5" />
        <path d="M34 44c6-5 14-5 20 0M48 64c6-5 14-5 20 0" stroke="var(--white)" strokeWidth="4" fill="none" strokeLinecap="round" />
      </svg>
    );
  if (kind === 'rock')
    return (
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        <ellipse cx="50" cy="86" rx="36" ry="7" fill="rgba(36,31,71,0.18)" />
        <path d="M14 80c0-26 14-46 34-46 8 0 12 4 16 8 14 0 24 16 24 38z" fill="var(--stone-500)" />
        <path d="M12 78c0-24 13-42 32-42 8 0 12 4 15 7 13 0 22 15 22 35z" fill="var(--stone-300)" />
        <path d="M30 50l10-8 8 6" stroke="var(--white)" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="88" rx="38" ry="7" fill="rgba(36,31,71,0.18)" />
      <circle cx="30" cy="62" r="24" fill="var(--grass-700)" /><circle cx="70" cy="62" r="24" fill="var(--grass-700)" />
      <circle cx="50" cy="44" r="28" fill="var(--grass-700)" /><circle cx="44" cy="38" r="12" fill="var(--grass-500)" />
      {[[30, 54], [62, 40], [70, 70], [46, 68], [52, 30]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.5" fill="var(--apple-500)" />)}
    </svg>
  );
}

export function CarrotArt() {
  return (
    <svg viewBox="0 0 50 72" width="100%" height="100%" aria-hidden="true">
      <g transform="rotate(12 25 40)">
        <path d="M18 14c-6-10 2-14 7-6M25 14c0-12 8-12 6-2M30 14c6-8 12-4 6 4" stroke="var(--leaf-500)" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M12 18h26c2 0 3 2 2 4L27 68c-1 3-3 3-4 0L10 22c-1-2 0-4 2-4z" fill="var(--carrot-700)" />
        <path d="M12 18h22c2 0 3 2 2 4L25 64c-1 3-2 3-3 0L10 22c-1-2 0-4 2-4z" fill="var(--carrot-500)" />
        <path d="M18 30h8M20 42h6" stroke="var(--carrot-700)" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function BurrowArt() {
  return (
    <svg viewBox="0 0 90 70" width="100%" height="100%" aria-hidden="true">
      <path d="M4 66C4 30 22 8 45 8s41 22 41 58z" fill="var(--earth-700)" />
      <path d="M4 66C4 32 20 12 42 12s38 20 40 54z" fill="var(--earth-500)" />
      <ellipse cx="45" cy="56" rx="20" ry="14" fill="var(--ink-900)" />
    </svg>
  );
}
