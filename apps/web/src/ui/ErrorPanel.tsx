import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './Button';
import { HillDisc } from './scenery/HillDisc';
import css from './ErrorPanel.module.css';

export interface ErrorAction { label: string; onAction: () => void; primary?: boolean }
/** Which little scene tells what happened (D-102): never a red alarm for a child. */
export type ErrorTone = 'lost' | 'broken' | 'locked' | 'offline';

const v = (n: string) => `var(${n})`;

/** The painted vignettes, on the 200 × 200 box of the hill disc; palette colours inline. */
const SCENES: Record<ErrorTone, ReactNode> = {
  // Martinel with a map: a signpost whose arrows point every way, and an open map on the grass.
  lost: (
    <g>
      <rect x="160" y="74" width="7" height="92" rx="3" fill={v('--wood-600')} />
      <path d="M128 80 h42 l9 8 -9 8 h-42 z" fill={v('--wood-400')} stroke={v('--wood-800')} strokeWidth="2" strokeLinejoin="round" />
      <path d="M198 104 h-42 l-9 8 9 8 h42 z" fill={v('--wood-400')} stroke={v('--wood-800')} strokeWidth="2" strokeLinejoin="round" />
      <path d="M142 84 c0 -6 10 -6 10 0 c0 4 -5 4 -5 8 M147 95 v0.5" fill="none" stroke={v('--wood-800')} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M118 166 l18 -10 20 8 20 -8 v18 l-20 8 -20 -8 -18 8 z" fill={v('--cream-50')} stroke={v('--earth-500')} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M136 156 v18 M156 164 v18" stroke={v('--earth-300')} strokeWidth="1.6" />
      <path d="M124 172 q8 -8 16 -2 t16 2 t14 -6" fill="none" stroke={v('--violet-500')} strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
      <path d="M166 160 l5 5 m0 -5 l-5 5" stroke={v('--carrot-700')} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  ),
  // A toppled signpost: the post leans in the grass, its board fell beside it.
  broken: (
    <g>
      <path d="M150 168 L178 92" stroke={v('--wood-600')} strokeWidth="8" strokeLinecap="round" />
      <path d="M118 158 l40 -12 6 16 -40 12 z" fill={v('--wood-400')} stroke={v('--wood-800')} strokeWidth="2" strokeLinejoin="round" />
      <path d="M128 162 l20 -6" stroke={v('--wood-800')} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
      <ellipse cx="186" cy="170" rx="7" ry="4.5" fill={v('--stone-300')} />
      <ellipse cx="110" cy="174" rx="5" ry="3.5" fill={v('--stone-500')} />
      <path d="M172 96 c6 -10 16 -8 18 -2 c-8 0 -12 4 -18 2 z" fill={v('--leaf-500')} />
    </g>
  ),
  // A closed garden gate between two posts, with its latch down.
  locked: (
    <g>
      <rect x="112" y="92" width="10" height="80" rx="3" fill={v('--wood-800')} />
      <rect x="182" y="92" width="10" height="80" rx="3" fill={v('--wood-800')} />
      <circle cx="117" cy="90" r="6" fill={v('--wood-600')} /><circle cx="187" cy="90" r="6" fill={v('--wood-600')} />
      <g fill={v('--wood-400')} stroke={v('--wood-600')} strokeWidth="1.6">
        <path d="M126 104 h52 v8 h-52 z" /><path d="M126 146 h52 v8 h-52 z" />
        <path d="M128 100 l4 -6 4 6 v66 h-8 z" /><path d="M141 100 l4 -6 4 6 v66 h-8 z" /><path d="M155 100 l4 -6 4 6 v66 h-8 z" /><path d="M168 100 l4 -6 4 6 v66 h-8 z" />
      </g>
      <path d="M126 112 L178 146" stroke={v('--wood-600')} strokeWidth="5" strokeLinecap="round" />
      <rect x="174" y="122" width="10" height="12" rx="2.5" fill={v('--stone-500')} />
      <circle cx="106" cy="166" r="6" fill={v('--dir-left')} /><circle cx="99" cy="170" r="5" fill={v('--sun-400')} />
    </g>
  ),
  // A little cloud with sleepy eyes: no connection, nothing broken.
  offline: (
    <g>
      <path d="M112 84 C 98 84 98 64 112 64 C 112 50 132 46 140 56 C 146 40 172 40 176 58 C 192 56 198 84 180 84 Z" fill={v('--white')} />
      <path d="M112 84 C 104 84 102 78 106 74 C 130 80 168 80 192 74 C 192 80 188 84 180 84 Z" fill={v('--sky-200')} />
      <path d="M134 68 q5 4 10 0 M158 68 q5 4 10 0" fill="none" stroke={v('--ink-700')} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M182 40 h8 l-8 9 h8 M194 26 h6 l-6 7 h6" fill="none" stroke={v('--white')} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
};

/**
 * Every recoverable error, shell and Play (doc 12 §B.12), told without alarm (D-102): no red, a small painted scene on
 * a hill disc (`tone`), the message and the actions. The message takes focus when the panel appears (not the first
 * button, so Enter never fires an action by surprise); `heading` makes it the page's h1 (the not-found screen).
 * `art` (a friend) stands on the hill beside the scene. The tone defaults to `lost` for a heading, else `broken`.
 */
export function ErrorPanel({ message, actions, art, heading, tone }: { message: string; actions: ErrorAction[]; art?: ReactNode; heading?: boolean; tone?: ErrorTone }) {
  const Message = heading ? 'h1' : 'h2';
  const ref = useRef<HTMLHeadingElement>(null);
  const scene = tone ?? (heading ? 'lost' : 'broken');
  const sorted = [...actions].sort((a, b) => Number(!!b.primary) - Number(!!a.primary));
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className={css.panel} data-tone={scene}>
      <HillDisc size="lg" className={css.disc} align={art && scene !== 'offline' ? 'start' : 'center'} scene={SCENES[scene]}>{art}</HillDisc>
      <Message ref={ref} tabIndex={-1} className={css.message}>{message}</Message>
      <div className={css.actions}>
        {sorted.map((a, i) => (
          <Button key={a.label} variant={a.primary || (i === 0 && !sorted.some((x) => x.primary)) ? 'primary' : 'quiet'}
            onClick={a.onAction}>{a.label}</Button>
        ))}
      </div>
    </div>
  );
}
