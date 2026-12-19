import { AnimatePresence, motion } from 'motion/react';
import { Pause, Timer, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { Button, Character, ProgressBar, StatPill, cn } from '@poiana/ui';
import type { PowerKind, TimedPower } from '../engine/types';
import type { SnakeStrings } from '../strings';
import { POWER_UI } from './meta';

export interface HudState {
  score: number;
  length: number;
  goal: { value: number; max: number; label: string } | null;
  /** The multiplier the run is on (0/1 = none). */
  combo: number;
  powers: Array<{ kind: TimedPower; left: number }>;
  /** Seconds left on a timed level, or null. */
  timeLeft: number | null;
}

export const EMPTY_HUD: HudState = { score: 0, length: 0, goal: null, combo: 0, powers: [], timeLeft: null };

export function sameHud(a: HudState, b: HudState): boolean {
  if (a.score !== b.score || a.length !== b.length || a.combo !== b.combo || a.timeLeft !== b.timeLeft) return false;
  if ((a.goal?.value ?? -1) !== (b.goal?.value ?? -1) || (a.goal?.max ?? -1) !== (b.goal?.max ?? -1)) return false;
  if (a.powers.length !== b.powers.length) return false;
  return a.powers.every((p, i) => p.kind === b.powers[i]!.kind && Math.abs(p.left - b.powers[i]!.left) < 0.01);
}

interface HudProps {
  t: SnakeStrings;
  hud: HudState;
  title: string;
  hearts?: number;
  best?: number;
  muted: boolean;
  still: boolean;
  canPause: boolean;
  onPause(): void;
  onExit(): void;
  onToggleSound(): void;
  pauseRef?: React.Ref<HTMLButtonElement>;
  /** Țup beside the goal: he hops each time `cheers` rises (every bite, every power-up) and celebrates once the level is won. */
  buddy?: { cheers: number; won: boolean };
}

/** The bar over the board: leave, the level and its goal, Țup cheering the child on, score, combo, hearts, sound and pause. */
export function Hud({ t, hud, title, hearts, best, muted, still, canPause, onPause, onExit, onToggleSound, pauseRef, buddy }: HudProps) {
  return (
    <div className="grid gap-2 px-3 pt-3 pb-2 sm:px-4">
      <div className="flex items-center gap-2 sm:gap-3">
        <Button variant="ghost" size="icon" aria-label={canPause ? t.hud.pause : t.hud.exit} onClick={canPause ? onPause : onExit}
          className="shrink-0 text-muted-foreground hover:text-heading [&_svg]:stroke-[3]">
          <X aria-hidden />
        </Button>
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="truncate text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{title}</p>
          {hud.goal ? (
            <ProgressBar value={hud.goal.value} max={hud.goal.max} size="md" aria-label={t.hud.progress}
              valueLabel={<span className="sr-only sm:not-sr-only">{hud.goal.label} {hud.goal.value} / {hud.goal.max}</span>} />
          ) : (
            <p className="flex items-center gap-1.5 text-small font-extrabold text-muted-foreground [&_svg]:size-4 [&_svg]:text-gold-600">
              <Trophy aria-hidden />{t.best(best ?? 0)}
              <span aria-hidden className="mx-1">·</span>{t.hud.length} {hud.length}
            </p>
          )}
        </div>
        {buddy && (
          <Character who="tup" size={48} pose={buddy.won ? 'celebrate' : 'idle'} react={buddy.cheers} motion={!still} shadow={false}
            className="-my-2 shrink-0 max-sm:hidden" />
        )}
        {hud.timeLeft !== null && (
          <span className={cn('inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2.5 text-h3 font-black tabular-nums [&_svg]:size-5',
            hud.timeLeft <= 10 ? 'bg-danger-soft text-danger-text' : 'bg-muted text-heading')}
            role="timer" aria-label={`${t.hud.timeLeft}: ${hud.timeLeft}`}>
            <Timer aria-hidden />{hud.timeLeft}
          </span>
        )}
        <Score label={t.hud.score} value={hud.score} />
        {hearts !== undefined && <StatPill kind="hearts" value={hearts} size="sm" label={t.hud.hearts} showDelta={false} className="max-sm:hidden" />}
        <Button variant="quiet" size="icon-sm" aria-label={muted ? t.hud.soundOn : t.hud.soundOff} aria-pressed={!muted} onClick={onToggleSound} className="shrink-0">
          {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
        </Button>
        <Button ref={pauseRef} variant="quiet" size="icon-sm" aria-label={t.hud.pause} onClick={onPause} disabled={!canPause} className="shrink-0">
          <Pause aria-hidden />
        </Button>
      </div>
      <div className="flex min-h-11 flex-wrap items-center gap-2" aria-label={t.hud.powers} role="group">
        <AnimatePresence initial={false} mode="popLayout">
          {hud.combo > 1 && (
            <motion.span key={`combo-${hud.combo}`} layout={!still}
              initial={still ? { opacity: 0 } : { scale: 0.4, opacity: 0, rotate: -12 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: still ? 1 : 0.6 }}
              transition={still ? { duration: 0.15 } : { type: 'spring', stiffness: 520, damping: 15 }}
              className={cn('inline-flex h-9 items-center rounded-full px-3 text-body font-black tracking-wide text-white shadow-[0_3px_0_var(--color-orange-700)]',
                hud.combo >= 4 ? 'bg-red-500' : hud.combo >= 3 ? 'bg-orange-500' : 'bg-gold-600')}>
              {t.combo(hud.combo)}
            </motion.span>
          )}
          {hud.powers.map((p) => <PowerChip key={p.kind} kind={p.kind} left={p.left} name={t.power[p.kind].name} still={still} />)}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <span className="slab-border inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-card px-3 tabular-nums">
      <span className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase max-sm:sr-only">{label}</span>
      <span className="text-h2 font-black text-heading">{value}</span>
    </span>
  );
}

/** An active power-up: its icon in a ring that empties as its time runs out. */
function PowerChip({ kind, left, name, still }: { kind: PowerKind; left: number; name: string; still: boolean }) {
  const ui = POWER_UI[kind];
  const r = 18;
  const c = 2 * Math.PI * r;
  const ending = left < 0.25;
  return (
    <motion.span layout={!still} initial={still ? { opacity: 0 } : { scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: still ? 1 : 0.5 }}
      transition={still ? { duration: 0.15 } : { type: 'spring', stiffness: 500, damping: 18 }}
      className={cn('inline-flex h-11 items-center gap-1.5 rounded-full py-1 pr-3 pl-1', ui.soft, ending && !still && 'animate-pulse')}>
      <span className="relative grid size-9 place-items-center">
        <svg viewBox="0 0 44 44" className={cn('absolute inset-0 size-full -rotate-90', ui.ring)} aria-hidden>
          <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" className="stroke-track" />
          <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" stroke="currentColor" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - left)} style={{ transition: still ? undefined : 'stroke-dashoffset 0.2s linear' }} />
        </svg>
        <span className={cn('relative grid place-items-center text-caption font-black [&_svg]:size-4 [&_svg]:stroke-[2.5]', ui.text)}>
          {ui.Icon ? <ui.Icon aria-hidden /> : 'x2'}
        </span>
      </span>
      <span className={cn('text-small font-extrabold', ui.text)}>{name}</span>
    </motion.span>
  );
}
