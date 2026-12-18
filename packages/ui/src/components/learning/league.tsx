import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronsDown, ChevronsUp } from 'lucide-react';
import { cn } from '../../lib/cn';
import { SPRING_POP } from './tones';

/*
 * The weekly league (D-128): a tier emblem and the table of the week, with a promotion zone at the top and a demotion
 * zone at the bottom. The table only draws rows it is given, sorted; who is in it and how they score is the app's.
 */

export type LeagueTier =
  | 'bronze' | 'silver' | 'gold' | 'sapphire' | 'ruby' | 'emerald' | 'amethyst' | 'pearl' | 'obsidian' | 'diamond';

/** Each tier's shield: its face, its darker rim and the light of its gem. */
const TIER_ART: Record<LeagueTier, { face: string; rim: string; gem: string }> = {
  bronze: { face: '#E59A5C', rim: '#A8612E', gem: '#FFD7B0' },
  silver: { face: '#C3CCD6', rim: '#8592A1', gem: '#F4F7FA' },
  gold: { face: '#FFC800', rim: '#CC9200', gem: '#FFF1A8' },
  sapphire: { face: '#3D8BFF', rim: '#1F5FC4', gem: '#BFE0FF' },
  ruby: { face: '#FF4B6E', rim: '#C21F45', gem: '#FFC2CF' },
  emerald: { face: '#2BD17E', rim: '#14945A', gem: '#B5F5D3' },
  amethyst: { face: '#A970FF', rim: '#7440C9', gem: '#E3CCFF' },
  pearl: { face: '#F2E6DA', rim: '#C4AE98', gem: '#FFFFFF' },
  obsidian: { face: '#4A4560', rim: '#26223A', gem: '#9C95C2' },
  diamond: { face: '#5CE1FF', rim: '#1AA6C9', gem: '#E8FBFF' },
};

export interface LeagueEmblemProps extends React.SVGAttributes<SVGSVGElement> {
  tier: LeagueTier;
  size?: number;
  /** Grey with no gem: a tier not reached yet. */
  locked?: boolean;
}

/** A league's shield in its tier's colours. */
export function LeagueEmblem({ tier, size = 56, locked = false, className, ...props }: LeagueEmblemProps) {
  const art = locked ? { face: '#D7DCE2', rim: '#AEB6C0', gem: '#EEF1F4' } : TIER_ART[tier];
  return (
    <svg viewBox="0 0 64 72" width={size} height={size * 72 / 64} aria-hidden className={cn('shrink-0', className)} {...props}>
      <path d="M32 3 58 12v22c0 17-11 29-26 35C17 63 6 51 6 34V12Z" fill={art.rim} />
      <path d="M32 7 54 15v18c0 15-9.5 25.5-22 31C19.5 58.5 10 48 10 33V15Z" fill={art.face} />
      <path d="M32 7 54 15v18c0 4-0.7 7.7-2 11L32 7Z" fill="#fff" opacity={0.18} />
      {!locked && <path d="m32 22 9 9-9 15-9-15Z" fill={art.gem} stroke={art.rim} strokeWidth={2.5} strokeLinejoin="round" />}
    </svg>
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
const MEDAL = ['bg-gold-500 text-gold-800', 'bg-[#C3CCD6] text-[#3A4450]', 'bg-[#E59A5C] text-[#5A2E0C]'];

/** The week's league table: rank, picture, name and XP, the zones marked by a labelled line. */
export function LeagueTable({
  rows, promote = 0, demote = 0, promoteLabel = 'Zona de promovare', demoteLabel = 'Zona de retrogradare',
  xpText = (xp) => `${xp.toLocaleString('ro-RO')} XP`, label = 'Clasamentul ligii', className, ...props
}: LeagueTableProps) {
  const reduce = useReducedMotion();
  const demoteFrom = demote > 0 ? rows.length - demote : rows.length;
  return (
    <div data-slot="league-table" className={cn('slab-border overflow-hidden rounded-2xl bg-card', className)} {...props}>
      <ol aria-label={label} className="grid">
        {rows.map((row, i) => (
          <React.Fragment key={row.id}>
            {i === demoteFrom && i > 0 && <Zone tone="demote">{demoteLabel}</Zone>}
            <motion.li
              layout={reduce ? false : 'position'}
              transition={SPRING_POP}
              aria-current={row.you ? 'true' : undefined}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5',
                row.you && 'bg-brand-50 dark:bg-brand-500/15',
              )}
            >
              <span className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full text-small font-extrabold tabular-nums',
                i < 3 ? MEDAL[i] : i < promote ? 'text-success-text' : i >= demoteFrom ? 'text-danger-text' : 'text-muted-foreground',
              )}>
                {i + 1}
              </span>
              <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full [&_svg]:size-full">
                {row.avatar ?? (
                  <span className={cn('grid size-full place-items-center text-body font-extrabold text-white', AVATAR_TONES[i % AVATAR_TONES.length])}>
                    {typeof row.name === 'string' ? row.name.trim().charAt(0).toUpperCase() : '?'}
                  </span>
                )}
              </span>
              <span className={cn('min-w-0 flex-1 text-body font-extrabold leading-tight [overflow-wrap:anywhere]', row.you ? 'text-brand-800 dark:text-brand-300' : 'text-heading')}>
                {row.name}
              </span>
              <span className="shrink-0 text-small font-bold tabular-nums text-muted-foreground">{xpText(row.xp)}</span>
            </motion.li>
            {i === promote - 1 && i < rows.length - 1 && <Zone tone="promote">{promoteLabel}</Zone>}
          </React.Fragment>
        ))}
      </ol>
    </div>
  );
}

function Zone({ tone, children }: { tone: 'promote' | 'demote'; children: React.ReactNode }) {
  const Icon = tone === 'promote' ? ChevronsUp : ChevronsDown;
  return (
    <li
      aria-hidden
      className={cn(
        'flex items-center gap-2 px-4 py-1.5 text-caption font-extrabold uppercase tracking-wide [&_svg]:size-4',
        tone === 'promote' ? 'text-success-text' : 'text-danger-text',
      )}
    >
      <span className="h-0.5 flex-1 rounded-full bg-current opacity-30" />
      <Icon />
      {children}
      <Icon />
      <span className="h-0.5 flex-1 rounded-full bg-current opacity-30" />
    </li>
  );
}
