import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowBigDown, ArrowBigUp } from 'lucide-react';
import { cn } from '../../lib/cn';
import { SPRING_POP } from './tones';

/*
 * The weekly league (D-128): a tier emblem and the table of the week, with a promotion zone at the top and a demotion
 * zone at the bottom. The table only draws rows it is given, sorted; who is in it and how they score is the app's.
 */

export type LeagueTier =
  | 'bronze' | 'silver' | 'gold' | 'sapphire' | 'ruby' | 'emerald' | 'amethyst' | 'pearl' | 'obsidian' | 'diamond';

/**
 * Each tier's colours, soft and flat: a lighter ring, the face, a darker lip under it, and its sign in a deeper shade
 * of the face.
 */
const TIER_ART: Record<LeagueTier, { ring: string; face: string; edge: string; sign: string }> = {
  bronze: { ring: '#EDAE7A', face: '#D9965C', edge: '#B87640', sign: '#9C5C2D' },
  silver: { ring: '#E0E8F0', face: '#C8D4DF', edge: '#A7B6C4', sign: '#7D8D9D' },
  gold: { ring: '#FFDC45', face: '#FFC800', edge: '#E0A600', sign: '#B07A00' },
  sapphire: { ring: '#62C6FF', face: '#1CB0F6', edge: '#0E8CCB', sign: '#0A6B9E' },
  ruby: { ring: '#FF8096', face: '#FF4B6E', edge: '#D63558', sign: '#A2203F' },
  emerald: { ring: '#66E5A2', face: '#2BD17E', edge: '#1AA864', sign: '#127A48' },
  amethyst: { ring: '#C9A2FF', face: '#A970FF', edge: '#8552D9', sign: '#6338AD' },
  pearl: { ring: '#FFF6EE', face: '#F0E2D4', edge: '#D3BFAB', sign: '#9E846B' },
  obsidian: { ring: '#706A8C', face: '#4F4966', edge: '#35314A', sign: '#221F31' },
  diamond: { ring: '#96ECFF', face: '#5CE1FF', edge: '#2BBDDF', sign: '#11859F' },
};
/** Not reached yet: the theme's own greys, so it sits quietly on light and on dark pages alike. */
const LOCKED_ART = { ring: 'var(--track)', face: 'var(--line-strong)', edge: 'var(--line-strong)', sign: 'var(--muted-foreground)' };

/** The plain shield: a league passed (in its colours) or not reached yet (grey, a keyhole). */
const SHIELD = 'M15 5h34a9 9 0 0 1 9 9v22c0 17-12 30-26 30S6 53 6 36V14a9 9 0 0 1 9-9Z';

/**
 * Each tier's own outline (a 64 × 72 box round its centre) for the league the child is in: the shape grows grander league
 * by league, so a child can tell the tiers apart by shape as well as by colour.
 */
const TIER_SHAPE: Record<LeagueTier, string> = {
  bronze: SHIELD,
  silver: 'M8 9q24-9 48 0v25c0 17-11 28-24 33C19 62 8 51 8 34Z',
  gold: 'M32 3 60 19v32L32 67 4 51V19Z',
  sapphire: 'M32 2 60 34 32 66 4 34Z',
  ruby: 'M20 4h24l16 16v28L44 64H20L4 48V20Z',
  emerald: 'M6 30C6 13 18 3 32 3s26 10 26 27v8c0 15-12 25-26 29C18 63 6 53 6 38Z',
  amethyst: 'M18 6h28l14 30-14 30H18L4 36Z',
  pearl: 'M32 4a30 30 0 1 1 0 60 30 30 0 1 1 0-60Z',
  obsidian: 'M32 4 60 24 50 64H14L4 24Z',
  diamond: 'M14 6h36l12 18-30 42L2 24Z',
};

/** Each tier's sign in the middle (original, from the glade: leaf, acorn, sun, drop, heart, clover, moon, snowflake, mountain, crown). */
const TIER_SIGN: Record<LeagueTier, React.ReactNode> = {
  bronze: <><path d="M21 47c0-15 10-24 23-24 0 15-9 24-23 24Z" /><path d="m22 46 13-13" fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={2.5} strokeLinecap="round" /></>,
  silver: <><path d="M20 31c0-7 5-10 12-10s12 3 12 10Z" /><path d="M23 33h18c0 9-4 15-9 17-5-2-9-8-9-17Z" /><path d="M32 21v-4" fill="none" strokeWidth={3} strokeLinecap="round" className="stroke-current" /></>,
  gold: <><circle cx="32" cy="35" r="7.5" /><path d="M32 20v5M32 45v5M17 35h5M42 35h5M21.4 24.4l3.5 3.5M39.1 42.1l3.5 3.5M21.4 45.6l3.5-3.5M39.1 27.9l3.5-3.5" fill="none" strokeWidth={3} strokeLinecap="round" className="stroke-current" /></>,
  sapphire: <path d="M32 20c7 9 11 15 11 20a11 11 0 0 1-22 0c0-5 4-11 11-20Z" />,
  ruby: <path d="M32 47c-9-6-13-11-13-16a6.5 6.5 0 0 1 13-2.5A6.5 6.5 0 0 1 45 31c0 5-4 10-13 16Z" />,
  emerald: <><circle cx="27" cy="30" r="5.5" /><circle cx="37" cy="30" r="5.5" /><circle cx="27" cy="40" r="5.5" /><circle cx="37" cy="40" r="5.5" /><path d="M32 35q4 8 8 12" fill="none" strokeWidth={2.5} strokeLinecap="round" className="stroke-current" /></>,
  amethyst: <path d="M37 21a14 14 0 1 0 6 25 11 11 0 1 1-6-25Z" />,
  pearl: <path d="M32 21v28M20 28l24 14M20 42l24-14M28 22l4 3 4-3M28 48l4-3 4 3" fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="stroke-current" />,
  obsidian: <path d="m18 46 10-17 5 8 4-6 9 15Z" />,
  diamond: <path d="m20 44 2-16 6 7 4-10 4 10 6-7 2 16Z" />,
};

const KEYHOLE = 'M32 25a6 6 0 0 1 3.4 10.9L37 45H27l1.6-9.1A6 6 0 0 1 32 25Z';
/** The face: the outline drawn smaller round the same centre (a rim shows round it). */
const INSET = 'translate(32 35) scale(0.78) translate(-32 -35)';

export interface LeagueEmblemProps extends React.SVGAttributes<SVGSVGElement> {
  tier: LeagueTier;
  size?: number;
  /**
   * `current`: the league the child is in, in its own outline with its sign;
   * `plain`: a league passed, a plain shield in its colours; `locked`: a league ahead, a grey shield with a keyhole.
   */
  look?: 'current' | 'plain' | 'locked';
  /** @deprecated use `look="locked"`. */
  locked?: boolean;
}

/**
 * A league's emblem (original art, D-128): soft and flat. Every corner is rounded (thick round joins), a ring a shade
 * lighter than the face, a darker lip below (it stands up off the page), two still bands of light across the face
 * (as a level done has; nothing moves), and in the current league its sign in a deeper shade of the face.
 */
export function LeagueEmblem({ tier, size = 56, look: lookProp, locked = false, className, ...props }: LeagueEmblemProps) {
  const look = lookProp ?? (locked ? 'locked' : 'current');
  const art = look === 'locked' ? LOCKED_ART : TIER_ART[tier];
  const shape = look === 'current' ? TIER_SHAPE[tier] : SHIELD;
  const face = `face-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg viewBox="0 0 64 72" width={size} height={size * 72 / 64} aria-hidden data-slot="league-emblem" data-tier={tier} data-look={look}
      className={cn('shrink-0 overflow-visible', className)} {...props}>
      <defs><clipPath id={face}><path d={shape} transform={INSET} /></clipPath></defs>
      {/* the lip below, the lighter ring, the face */}
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d={shape} transform="translate(0 3.5)" fill={art.edge} stroke={art.edge} strokeWidth={6} />
        <path d={shape} fill={art.ring} stroke={art.ring} strokeWidth={6} />
        <path d={shape} transform={INSET} fill={art.face} stroke={art.face} strokeWidth={4} />
      </g>
      {/* two still bands of light across the face (a wide one and a thin one), as on a level done */}
      <g clipPath={`url(#${face})`} fill="#fff" opacity={look === 'locked' ? 0.1 : 0.25}>
        <path d="M-6 56 52-2h14L8 70Z" />
        <path d="M14 66 70 10h6L20 72Z" />
      </g>
      {look === 'locked' && <path d={KEYHOLE} fill={art.sign} opacity={0.45} />}
      {look === 'current' && <g fill={art.sign} color={art.sign}>{TIER_SIGN[tier]}</g>}
    </svg>
  );
}

export interface LeagueLadderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The leagues to show, in order (a window round the child's). */
  tiers: readonly LeagueTier[];
  /** The child's league: drawn bigger in its own outline; those before it plain, those after it locked. */
  current: LeagueTier;
  /** The size of the other emblems; the current one is half as big again. */
  size?: number;
}

/**
 * The leagues in a row: those passed plain, the child's own bigger in its outline with its sign, those ahead locked.
 * Still, and all there from the start (product owner: no pop-in, no floating).
 */
export function LeagueLadder({ tiers, current, size = 40, className, ...props }: LeagueLadderProps) {
  const at = tiers.indexOf(current);
  return (
    <div data-slot="league-ladder" className={cn('flex items-center justify-center gap-1.5 sm:gap-3', className)} {...props}>
      {tiers.map((tier, i) => (
        <span key={tier} className="inline-grid">
          <LeagueEmblem tier={tier} size={i === at ? Math.round(size * 1.5) : size} look={i === at ? 'current' : i < at ? 'plain' : 'locked'} />
        </span>
      ))}
    </div>
  );
}

export interface LeagueRow {
  id: string;
  name: React.ReactNode;
  xp: number;
  /** A picture for the row; a disc with the name's first letter by default. */
  avatar?: React.ReactNode;
  /** The player's own row: highlighted and scrolled into view. */
  you?: boolean;
}

export interface LeagueTableProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The participants, best first. */
  rows: LeagueRow[];
  /** How many at the top move up a tier at the end of the week (0 in the top tier). */
  promote?: number;
  /** How many at the bottom move down (0 in the first tier). */
  demote?: number;
  promoteLabel?: React.ReactNode;
  demoteLabel?: React.ReactNode;
  xpText?: (xp: number) => string;
  /** The accessible name of the list. */
  label?: string;
}

const AVATAR_TONES = ['bg-green-500', 'bg-blue-500', 'bg-orange-500', 'bg-purple-500', 'bg-red-500', 'bg-gold-500'];
/** Each medal's flat colours: its ribbon (and the ribbon's far, darker side), a lighter ring, the face, the lip below, the number. */
const MEDAL = [
  { ribbon: '#FF4B4B', ribbonDark: '#D93636', ring: '#FFDC45', face: '#FFC800', edge: '#E0A600', ink: '#8A5A00' },
  { ribbon: '#1CB0F6', ribbonDark: '#1590CC', ring: '#EEF2F6', face: '#CBD5DF', edge: '#A7B6C4', ink: '#4F5B69' },
  { ribbon: '#58CC02', ribbonDark: '#46A302', ring: '#F2B886', face: '#E09A5E', edge: '#B87640', ink: '#6B3613' },
];

/**
 * A medal for the first three places (original art, D-128): a coin on a ribbon. Two wide ribbon tails with notched
 * ends (the far one a shade darker), a lighter ring round the face, a darker lip below, two still bands of light
 * across the face, and the place in the medal's deep shade (its number for screen readers is the row's own).
 */
function Medal({ place }: { place: number }) {
  const m = MEDAL[place - 1]!;
  const clip = `medal-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg viewBox="0 0 36 42" aria-hidden className="h-11 w-[38px] shrink-0">
      <defs><clipPath id={clip}><circle cx="18" cy="15.5" r="9.6" /></clipPath></defs>
      <g strokeLinejoin="round" strokeWidth={1.4}>
        <path d="M21.5 23 25.6 39.6l-3.4-2.2-3 2.9-3.7-15.4Z" fill={m.ribbonDark} stroke={m.ribbonDark} />
        <path d="M14.5 23 10.4 39.6l3.4-2.2 3 2.9 3.7-15.4Z" fill={m.ribbon} stroke={m.ribbon} />
      </g>
      <circle cx="18" cy="17" r="13" fill={m.edge} />
      <circle cx="18" cy="15.5" r="13" fill={m.ring} />
      <circle cx="18" cy="15.5" r="9.6" fill={m.face} />
      <g clipPath={`url(#${clip})`} fill="#fff" opacity={0.3}>
        <path d="M4 22 20 2h6L10 26Z" />
        <path d="M14 28 30 8h2.5L16.5 30Z" />
      </g>
      <text x="18" y="20" textAnchor="middle" fontSize="13" fontWeight="900" fill={m.ink}>{place}</text>
    </svg>
  );
}

type Zoned = 'promote' | 'demote' | 'safe';
const YOU: Record<Zoned, { row: string; text: string }> = {
  promote: { row: 'bg-success-soft', text: 'text-success-text' },
  demote: { row: 'bg-danger-soft', text: 'text-danger-text' },
  safe: { row: 'bg-info-soft', text: 'text-info-text' },
};

/**
 * The week's league table, as an open list on the page: the first three on medals, then every place numbered in its
 * zone's colour (green: moves up, red: moves down), each zone marked by its words between arrows, and the child's own
 * row tinted in the colour of the zone it is in.
 */
export function LeagueTable({
  rows, promote = 0, demote = 0, promoteLabel = 'Zona de promovare', demoteLabel = 'Zona de retrogradare',
  xpText = (xp) => `${xp.toLocaleString('ro-RO')} XP`, label = 'Clasamentul ligii', className, ...props
}: LeagueTableProps) {
  const reduce = useReducedMotion();
  const demoteFrom = demote > 0 ? rows.length - demote : rows.length;
  const zoneAt = (i: number): Zoned => (i < promote ? 'promote' : i >= demoteFrom ? 'demote' : 'safe');
  return (
    <div data-slot="league-table" className={cn('grid', className)} {...props}>
      <ol aria-label={label} className="grid gap-1">
        {rows.map((row, i) => (
          <React.Fragment key={row.id}>
            {i === demoteFrom && i > 0 && <Zone tone="demote">{demoteLabel}</Zone>}
            <motion.li
              layout={reduce ? false : 'position'}
              transition={SPRING_POP}
              aria-current={row.you ? 'true' : undefined}
              className={cn('flex items-center gap-3 rounded-2xl px-3 py-2', row.you && YOU[zoneAt(i)].row)}
            >
              <span className={cn(
                'grid w-10 shrink-0 place-items-center text-body font-extrabold tabular-nums',
                zoneAt(i) === 'promote' ? 'text-success-text' : zoneAt(i) === 'demote' ? 'text-danger-text' : 'text-muted-foreground',
              )}>
                {i < 3 ? <><Medal place={i + 1} /><span className="sr-only">{i + 1}</span></> : i + 1}
              </span>
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full [&_svg]:size-full">
                {row.avatar ?? (
                  <span className={cn('grid size-full place-items-center text-h3 font-extrabold text-white', AVATAR_TONES[i % AVATAR_TONES.length])}>
                    {typeof row.name === 'string' ? row.name.trim().charAt(0).toUpperCase() : '?'}
                  </span>
                )}
              </span>
              <span className={cn('min-w-0 flex-1 text-body font-extrabold leading-tight [overflow-wrap:anywhere]', row.you ? YOU[zoneAt(i)].text : 'text-heading')}>
                {row.name}
              </span>
              <span className={cn('shrink-0 text-small font-bold tabular-nums', row.you ? YOU[zoneAt(i)].text : 'text-muted-foreground')}>{xpText(row.xp)}</span>
            </motion.li>
            {i === promote - 1 && i < rows.length - 1 && <Zone tone="promote">{promoteLabel}</Zone>}
          </React.Fragment>
        ))}
      </ol>
    </div>
  );
}

/** A zone's mark: its words between two arrows (up for the zone that moves up, down for the one that moves down). */
function Zone({ tone, children }: { tone: 'promote' | 'demote'; children: React.ReactNode }) {
  const Icon = tone === 'promote' ? ArrowBigUp : ArrowBigDown;
  return (
    <li
      aria-hidden
      className={cn(
        'flex items-center justify-center gap-2 py-3 text-caption font-extrabold uppercase tracking-wide [&_svg]:size-5 [&_svg]:fill-current',
        tone === 'promote' ? 'text-success-text' : 'text-danger-text',
      )}
    >
      <Icon />
      {children}
      <Icon />
    </li>
  );
}
