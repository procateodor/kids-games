import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@poiana/ui';
import type { Picture as PictureData, Shape, Thing } from '../engine/types';

/**
 * A question's picture (D-196), drawn in code from the question's numbers: rows of things to count, a shape, a row of
 * shapes with an empty place, ribbons of little squares, a clock's face. Original art, flat, few large shapes; the
 * colours are fixed and each has a darker outline of its own, so a picture reads on a light card, a dark one and the
 * chalkboard alike. No shape is told from another by its colour alone: every one has its own outline.
 *
 * The picture is an image with words (`alt`): what is drawn, item by item, never what it comes to (questions/gen.ts).
 */

const INK = '#14303F';
/** The light on a round thing: a short white stroke, high on its left. */
const light = (d: string) => <path d={d} fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.7" strokeLinecap="round" />;

/** Each thing in a 24 × 24 box. */
const THINGS: Record<Thing, ReactNode> = {
  apple: (
    <>
      <path d="M12 8.2c-3.4-2.2-7.6-.2-7.6 4.5 0 4.3 2.8 8.3 5.5 8.3 1 0 1.4-.5 2.1-.5s1.1.5 2.1.5c2.7 0 5.5-4 5.5-8.3 0-4.7-4.2-6.7-7.6-4.5Z" fill="#FF4B4B" stroke="#C11F1F" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M12 8.2c0-2.1.6-3.6 1.9-4.7" fill="none" stroke="#8A4F17" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M13.3 5.6c1.3-1.9 3.3-2.4 5.2-1.7-.9 2-2.9 2.8-5.2 1.7Z" fill="#58CC02" />
      {light('M6.9 13.2c0-1.5.6-2.6 1.7-3.1')}
    </>
  ),
  carrot: (
    <>
      <path d="M8.3 9.3c2.3-2.3 6-1.6 7.3.7 1.3 2.4.2 4.4-2.4 6.2L5 21.5c-1.2.7-2.3-.4-1.6-1.6Z" fill="#FF9600" stroke="#C26A00" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9 9.7l2 1.9M12.8 15.5l-2-1.9M6.3 14l1.7 1.6" fill="none" stroke="#C26A00" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M15 9c.2-2.6 1.4-4.6 3.4-5.7M15.5 9.5c2.4-.9 4.6-.6 6 .8M15.2 9.2c1.3-2.2 3.3-3.3 5.6-3.1" fill="none" stroke="#3E9A00" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  star: (
    <>
      <path d={starPath(12, 12.6, 10.2, 4.5)} fill="#FFC800" stroke="#CD7900" strokeWidth="1.2" strokeLinejoin="round" />
      {light('M9.9 11.2l1.5-3.1')}
    </>
  ),
  fish: (
    <>
      <path d="M16.5 12c2.3-1 3.9-2.6 5-5 .7 3.3.7 6.7 0 10-1.1-2.4-2.7-4-5-5Z" fill="#1482B8" />
      <ellipse cx="10" cy="12" rx="8" ry="5.4" fill="#1CB0F6" stroke="#1482B8" strokeWidth="1.2" />
      <path d="M9.5 6.8c1-2.3 3-3 5-2.6-.2 1.6-.7 2.7-1.7 3.5Z" fill="#1482B8" />
      <circle cx="6.1" cy="10.8" r="1.9" fill="#FFFFFF" /><circle cx="5.7" cy="10.9" r="1.1" fill={INK} />
      <path d="M3.2 13.4c.8.7 1.7.8 2.6.3" fill="none" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
      <path d="M11.5 9c1.3 1.9 1.3 4.1 0 6" fill="none" stroke="#1482B8" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  flower: (
    <>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="12" cy="6.2" rx="3.6" ry="4.6" fill="#FF86D0" stroke="#D9539F" strokeWidth="1" transform={`rotate(${a} 12 12)`} />)}
      <circle cx="12" cy="12" r="3.4" fill="#FFC800" stroke="#CD7900" strokeWidth="1" />
      <g fill="#CD7900"><circle cx="10.9" cy="11.2" r="0.55" /><circle cx="13.2" cy="11.5" r="0.55" /><circle cx="11.9" cy="13.3" r="0.55" /></g>
    </>
  ),
  heart: (
    <>
      <path d="M12 21C5.5 16 2.5 12.4 2.5 8.6a4.9 4.9 0 0 1 9.5-1.9 4.9 4.9 0 0 1 9.5 1.9C21.5 12.4 18.5 16 12 21Z" fill="#FF4B4B" stroke="#C11F1F" strokeWidth="1.2" strokeLinejoin="round" />
      {light('M5.2 9.2c0-1.6.8-2.5 2.1-2.7')}
    </>
  ),
  leaf: (
    <>
      <path d="M4 20C3 11 8 4 20.5 3.5 21 13 15 20 4 20Z" fill="#58CC02" stroke="#3E9A00" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M4 20 15.5 8.5M9 15V10.5M12.5 11.5H17" fill="none" stroke="#3E9A00" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  egg: (
    <>
      <path d="M12 2.5c4 0 7.5 6 7.5 11.2 0 4.6-3.2 7.8-7.5 7.8s-7.5-3.2-7.5-7.8C4.5 8.5 8 2.5 12 2.5Z" fill="#FFF3DC" stroke="#C99A55" strokeWidth="1.4" />
      <path d="M17 15.8c-.6 1.7-1.9 2.8-3.7 3.2" fill="none" stroke="#E8CFA0" strokeWidth="1.5" strokeLinecap="round" />
      <g fill="#E2B878"><circle cx="9.5" cy="10" r="0.9" /><circle cx="14" cy="8.5" r="0.7" /><circle cx="14.5" cy="13" r="0.9" /><circle cx="9" cy="15.5" r="0.7" /></g>
    </>
  ),
  sun: (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M12 1.5v3.2" stroke="#CD7900" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />)}
      <circle cx="12" cy="12" r="5.8" fill="#FFC800" stroke="#CD7900" strokeWidth="1.2" />
      <g fill={INK}><circle cx="10" cy="11.3" r="0.9" /><circle cx="14" cy="11.3" r="0.9" /></g>
      <path d="M10 13.7c1.1 1.2 2.9 1.2 4 0" fill="none" stroke={INK} strokeWidth="1" strokeLinecap="round" />
    </>
  ),
  moon: (
    <>
      <path d="M15.5 2.8A9.6 9.6 0 1 0 21.2 16.5 7.8 7.8 0 0 1 15.5 2.8Z" fill="#FFE98A" stroke="#CD9A00" strokeWidth="1.3" strokeLinejoin="round" />
      <g fill="#EBC54A"><circle cx="7.3" cy="9" r="1.3" /><circle cx="6.8" cy="14" r="0.9" /><circle cx="11" cy="17.2" r="1.4" /></g>
    </>
  ),
  cloud: (
    <>
      <path d="M6.5 19a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5-1.4A5.2 5.2 0 0 1 17.5 19Z" fill="#DDF3FE" stroke="#1CB0F6" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8 9.9c.4-1.4 1.4-2.4 2.8-2.8" fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" /><path d="M9 16.3h6.5" stroke="#A9DDF8" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  house: (
    <>
      <path d="M5 11.5h14V21H5Z" fill="#FFF3DC" stroke="#C99A55" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M2.5 12 12 3l9.5 9Z" fill="#FF4B4B" stroke="#C11F1F" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M7 21v-6h4V21Z" fill="#8A4F17" /><circle cx="10" cy="18.2" r="0.5" fill="#FFC800" />
      <path d="M13.2 14.2h3.8v3.6h-3.8Z" fill="#BFE8FF" stroke="#C99A55" strokeWidth="0.9" strokeLinejoin="round" /><path d="M15.1 14.2v3.6M13.2 16h3.8" stroke="#C99A55" strokeWidth="0.7" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="12" r="4.5" fill="none" stroke="#E0A800" strokeWidth="3" />
      <path d="M12 12h9.5M17.5 12v4M21 12v3" fill="none" stroke="#E0A800" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  umbrella: (
    <>
      <path d="M12 12.5V19a2.2 2.2 0 0 1-4.4 0" fill="none" stroke="#8A4F17" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M2.5 12.5a9.5 9.5 0 0 1 19 0Z" fill="#CE82FF" stroke="#8A4FB3" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M8 12.5C8 8 9.5 5 12 3c2.5 2 4 5 4 9.5Z" fill="#E3B5FF" stroke="#8A4FB3" strokeWidth="1" strokeLinejoin="round" />
      <path d="M12 3V1.8" stroke="#8A4FB3" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
};

function starPath(cx: number, cy: number, outer: number, inner: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    d += `${i === 0 ? 'M' : 'L'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  }
  return `${d}Z`;
}
function polygon(n: number, cx: number, cy: number, r: number, turn = -90): string {
  return Array.from({ length: n }, (_, i) => {
    const a = ((turn + (i * 360) / n) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

/** Each shape's own colour and darker outline. */
const SHAPE_INK: Record<Shape, readonly [string, string]> = {
  circle: ['#1CB0F6', '#1482B8'], square: ['#58CC02', '#3E9A00'], triangle: ['#FF9600', '#C26A00'], rectangle: ['#CE82FF', '#8A4FB3'],
  pentagon: ['#FF86D0', '#D9539F'], hexagon: ['#2EC4B6', '#1B8F84'], star: ['#FFC800', '#CD7900'], heart: ['#FF4B4B', '#C11F1F'], diamond: ['#7A8CFF', '#4B5BD6'],
};

/** A shape in a 24 × 24 box. */
function shape(s: Shape): ReactNode {
  const [fill, stroke] = SHAPE_INK[s];
  const p = { fill, stroke, strokeWidth: 1.4, strokeLinejoin: 'round' as const };
  switch (s) {
    case 'circle': return <circle cx="12" cy="12" r="9.6" {...p} />;
    case 'square': return <rect x="3" y="3" width="18" height="18" rx="1.2" {...p} />;
    case 'triangle': return <polygon points="12,3 22,20.5 2,20.5" {...p} />;
    case 'rectangle': return <rect x="1.5" y="6" width="21" height="12" rx="1.2" {...p} />;
    case 'pentagon': return <polygon points={polygon(5, 12, 12.7, 10.2)} {...p} />;
    case 'hexagon': return <polygon points={polygon(6, 12, 12, 10.4, 0)} {...p} />;
    case 'star': return <path d={starPath(12, 12.6, 10.2, 4.5)} {...p} />;
    case 'heart': return <path d="M12 21C5.5 16 2.5 12.4 2.5 8.6a4.9 4.9 0 0 1 9.5-1.9 4.9 4.9 0 0 1 9.5 1.9C21.5 12.4 18.5 16 12 21Z" {...p} />;
    case 'diamond': return <polygon points="12,1.5 19.5,12 12,22.5 4.5,12" {...p} />;
  }
}

const at = (x: number, y: number, scale = 1) => `translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}`;

interface Drawn { w: number; h: number; cell: string; body: ReactNode }

function draw(p: PictureData): Drawn {
  switch (p.kind) {
    case 'things': {
      // (a single short row has the card to itself: its things are drawn larger)
      const cols = Math.max(...p.rows.map((r) => r.n));
      return {
        w: cols * 26, h: p.rows.length * 26, cell: `calc(var(--quiz-cell) * ${cols * (p.rows.length === 1 && cols <= 6 ? 1.5 : 1)})`,
        body: p.rows.map((r, y) => Array.from({ length: r.n }, (_, x) => {
          const out = x >= r.n - (r.gone ?? 0);
          return (
            <g key={`${y}-${x}`} transform={at(x * 26 + 1, y * 26 + 1)}>
              <g opacity={out ? 0.4 : 1}>{THINGS[r.thing]}</g>
              {out && <path d="M2 22 22 2" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />}
            </g>
          );
        })),
      };
    }
    case 'thing': return { w: 24, h: 24, cell: 'calc(var(--quiz-cell) * 2.8)', body: THINGS[p.thing] };
    case 'shape': return { w: 24, h: 24, cell: 'calc(var(--quiz-cell) * 2.8)', body: shape(p.shape) };
    case 'pattern': {
      const n = p.shapes.length + 1;
      return {
        w: n * 26, h: 26, cell: `calc(var(--quiz-cell) * ${n} * 1.1)`,
        body: (
          <>
            {p.shapes.map((s, i) => <g key={i} transform={at(i * 26 + 1, 1)}>{shape(s)}</g>)}
            <g transform={at(p.shapes.length * 26 + 1, 1)}>
              <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3.5 3" />
              <text x="12" y="17" textAnchor="middle" fontSize="14" fontWeight="800" fill="currentColor">?</text>
            </g>
          </>
        ),
      };
    }
    case 'ribbons': {
      const longest = Math.max(...p.ribbons.map((r) => r.length));
      return {
        w: 30 + longest * 16 + 2, h: p.ribbons.length * 24, cell: `calc(var(--quiz-cell) * ${(30 + longest * 16) / 26})`,
        body: p.ribbons.map((r, y) => (
          <g key={y} transform={at(0, y * 24)}>
            <g transform={at(1, 2, 0.84)}>{shape(r.mark)}</g>
            {Array.from({ length: r.length }, (_, x) => <rect key={x} x={30 + x * 16} y="5" width="14.5" height="14" rx="2.5" fill="#FF86D0" stroke="#D9539F" strokeWidth="1.2" />)}
          </g>
        )),
      };
    }
    case 'clock': {
      const hour = ((p.hour % 12) + p.minute / 60) * 30;
      const minute = p.minute * 6;
      return {
        w: 100, h: 100, cell: 'calc(var(--quiz-cell) * 4.2)',
        body: (
          <>
            <circle cx="50" cy="50" r="47" fill="#FFFFFF" stroke="#1CB0F6" strokeWidth="5" />
            {Array.from({ length: 12 }, (_, i) => {
              const a = ((i + 1) * 30 - 90) * (Math.PI / 180);
              return <text key={i} x={50 + 37 * Math.cos(a)} y={50 + 37 * Math.sin(a) + 3.9} textAnchor="middle" fontSize="11" fontWeight="800" fill={INK}>{i + 1}</text>;
            })}
            {/* the short hand, thick; the long hand, thin. Both end inside the ring of numbers: a hand across a number hides the one it points at */}
            <path d="M50 50V33" stroke={INK} strokeWidth="5.5" strokeLinecap="round" transform={`rotate(${hour} 50 50)`} />
            <path d="M50 50V21.5" stroke="#FF4B4B" strokeWidth="3" strokeLinecap="round" transform={`rotate(${minute} 50 50)`} />
            <circle cx="50" cy="50" r="4" fill={INK} />
          </>
        ),
      };
    }
  }
}

/** `small`: beside its line in the list of what is to be remembered. */
export function Picture({ picture, alt, small = false, className }: { picture: PictureData; alt: string; small?: boolean; className?: string }) {
  const d = draw(picture);
  return (
    <svg role="img" aria-label={alt} data-picture={picture.kind} viewBox={`0 0 ${d.w} ${d.h}`} style={{ maxWidth: d.cell } as CSSProperties}
      className={cn('block h-auto w-full', small ? '[--quiz-cell:min(--spacing(5),6vw)] short:[--quiz-cell:--spacing(4)]' : ['[--quiz-cell:--spacing(8.5)] short:[--quiz-cell:--spacing(6)] [@media(min-width:768px)_and_(min-height:700px)]:[--quiz-cell:--spacing(11)]',
        '[@media(min-width:700px)_and_(min-height:900px)]:[--quiz-cell:--spacing(15)]'], className)}>
      {d.body}
    </svg>
  );
}
