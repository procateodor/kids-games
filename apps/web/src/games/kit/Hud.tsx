import { Fragment, createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Timer, Volume2, VolumeX, X } from 'lucide-react';
import { Button, Character, HeartIcon, ProgressBar, TrophyIcon, cn, formatCount, type CharacterId } from '@poiana/ui';
import { PILL } from './pills';
import { BIG_SCREEN, SHORT_SCREEN } from './screen';
import type { ShellStrings } from './strings';

/**
 * What the play screen adds to a game's band (D-148): the pills a finished run earned (XP, the streak, a quest). The
 * screen provides them and the bar shows them after the game's own chips, so nothing floats over the board or the bar.
 */
export const HudRewards = createContext<ReactNode>(null);

/** One reading of the bar (the time, the score, the hearts): a flat chip of one height, its sign or its word, then the number. */
export function Chip({ children, tone = 'plain', className, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: 'plain' | 'alert' }) {
  return (
    // (slimmer under 360 px wide, so the leave key, two readings and the two keys stand on one line, D-178)
    <span className={cn('inline-flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-3 text-h3 font-black tabular-nums [&_svg]:size-6 max-[639px]:h-[44px] max-[639px]:px-[min(0.75rem,3.5vw)] max-[639px]:text-[length:min(var(--text-h3),6vw)] max-[639px]:[&_svg]:size-[min(1.5rem,7vw)] short:h-[44px] short:text-[length:min(var(--text-h3),3.6vw)] max-[359px]:gap-1 max-[359px]:px-2 max-[359px]:text-[length:min(var(--text-body),6vw)] max-[359px]:[&_svg]:size-5',
      'transition-colors duration-200', tone === 'alert' ? 'bg-danger-soft text-danger-text' : 'bg-muted text-heading', className)} {...props}>
      {children}
    </span>
  );
}

/** A value that changes again within this long is one that runs (metres, a combo's points), and does not pop. */
const RUNNING_MS = 900;

/**
 * A chip's number: it swells for a moment when it changes, so a life lost or points won are seen where they are counted.
 * A clock and a number that keeps running stay still.
 */
function Reading({ value, digits, still }: { value: ReactNode; digits?: number; still: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef({ value, at: -Infinity });
  useEffect(() => {
    if (Object.is(last.current.value, value)) return;
    const now = performance.now();
    const running = now - last.current.at < RUNNING_MS;
    last.current = { value, at: now };
    if (!still && !running) ref.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.28)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
  }, [value, still]);
  return <span ref={ref} className="text-right" style={digits ? { minWidth: `${digits}ch` } : undefined}>{value}</span>;
}

/** A reading as plain data: a sign or a short word (hidden on a phone, still read out), then the value. */
export interface HudChip {
  id: string;
  icon?: ReactNode;
  label?: string;
  value: ReactNode;
  tone?: 'plain' | 'alert';
  /** `timer` for a clock that runs down. */
  role?: 'timer';
  /** What a screen reader says in place of the sign and the number. */
  ariaLabel?: string;
  /** How many digits the value keeps room for, so the chip (and the goal's bar beside it) does not move as it grows. */
  digits?: number;
}

/** The seconds left on a timed level: a clock, red in the last ten seconds. */
export const timeChip = (t: ShellStrings, timeLeft: number): HudChip => ({
  id: 'time', icon: <Timer aria-hidden className="size-5!" />, value: timeLeft, digits: timeLeft > 99 ? 3 : 2, tone: timeLeft <= 10 ? 'alert' : 'plain', role: 'timer',
  ariaLabel: `${t.hud.timeLeft}: ${timeLeft}`,
});
/** The score, under its word. */
export const scoreChip = (t: ShellStrings, score: number): HudChip => ({ id: 'score', label: t.hud.score, value: score, digits: score > 9999 ? 5 : 4 });

export interface HudProps {
  t: ShellStrings;
  /** The level's name, or the mode and the difficulty. */
  title: string;
  /** The goal's count, drawn as the bar under the name; null when the run has no goal (endless). */
  progress: { value: number; max: number; label: string } | null;
  /** With no goal: a short reading after the best score („Lungime 7”). */
  detail?: string;
  /** The readings, left to right, before the hearts. */
  chips: HudChip[];
  /** Shown as a chip when given (adventure). */
  hearts?: number;
  /** The best score so far, shown when the run has no goal. */
  best?: number;
  muted: boolean;
  still: boolean;
  canPause: boolean;
  onPause(): void;
  onExit(): void;
  onToggleSound(): void;
  pauseRef?: React.Ref<HTMLButtonElement>;
  /** Țup beside the goal: he hops each time `cheers` rises and celebrates once the level is won. */
  buddy?: { cheers: number; won: boolean; /** Who it is: Țup, unless the game is another friend's. */ who?: CharacterId };
  /** The row under the bar, kept for what only this game shows (Snake's combo and the powers in use), and its name. */
  extras?: ReactNode;
  extrasLabel?: string;
  /** A short message of the moment (`Callout`), at the end of the same row: in the bar's band, not over the board. */
  callout?: ReactNode;
}

/**
 * The bar's keys: 48 px for a finger whatever the size of the reader's text (in rem they grew with it, and at twice the
 * size the pause key stood past a phone's edge). On a phone under 360 px wide the two at the end are 40, with a reach of 44.
 */
const BAR_KEY = 'size-[48px] shrink-0 [&_svg]:size-[24px]';
const SLIM_KEY = 'max-[359px]:size-[40px] max-[359px]:after:absolute max-[359px]:after:-inset-[4px] max-[359px]:[&_svg]:size-[20px]';
/** The two keys beside three readings, on a phone under 390 px wide: as they are under 360 for everyone (D-205). */
const FULL_KEY = 'max-[389px]:size-[40px] max-[389px]:after:absolute max-[389px]:after:-inset-[4px] max-[389px]:[&_svg]:size-[20px]';

/** The narrowest the level's name and bar may be beside the rest of the bar's line (11rem): any less is a stub. */
const READABLE = 176;

/**
 * What the level's name takes whole, with the goal's count at its other end (from a tablet up): on a tablet held upright
 * 176 px were enough for the bar and not for its name („PRIMII MOFT…” with half a screen free under it).
 */
function nameRoom(row: HTMLElement): number {
  const name = row.querySelector<HTMLElement>('[data-hud-name]');
  const count = row.querySelector<HTMLElement>('[data-hud-count]');
  if (!name || !count || typeof document.createRange().getBoundingClientRect !== 'function') return 0;
  const text = document.createRange();
  text.selectNodeContents(name);
  const beside = count.getBoundingClientRect().width;
  return beside > 1 ? text.getBoundingClientRect().width + beside + 14 : 0;
}

/** The same on a phone held on its side, where the name shares its line with the goal's count (15rem). */
const READABLE_SHORT = 240;

/**
 * Whether the bar's line leaves its progress too little room (D-178): the line's width less everything else on it (the
 * leave key, Țup, the readings, the keys, and the gaps between them). `crowded`: the progress takes a row of its own;
 * those others keep their widths whichever way the line is laid out, so the answer never flips back and forth. A phone
 * on its side always keeps one line; there `tight` (D-204) says that the friend, the hearts and the readings' words give way to the
 * level's name („GRI…” told nobody anything). The room they would take is remembered while they are away, so that
 * answer does not flip either. Measured again when the line or any of them changes size.
 */
function useRoom(row: { current: HTMLDivElement | null }, hasProgress: boolean): 'plenty' | 'crowded' | 'tight' {
  const [room, setRoom] = useState<'plenty' | 'crowded' | 'tight'>('plenty');
  const shown = useRef(room);
  shown.current = room;
  const full = useRef(0);
  const name = useRef(0);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) { setRoom('plenty'); return; }
    const measure = () => {
      // (each one's box as drawn: Țup is an SVG, which has no offsetWidth; one that is hidden measures 0 and takes no gap)
      const others = [...el.children].filter((c) => !c.hasAttribute('data-hud-progress')).map((c) => c.getBoundingClientRect().width).filter((w) => w > 0);
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const taken = others.reduce((sum, w) => sum + w, 0) + gap * others.length;
      if (window.matchMedia?.(SHORT_SCREEN).matches) {
        if (!hasProgress) { setRoom('plenty'); return; }
        if (shown.current !== 'tight') { full.current = taken; name.current = Math.min(el.clientWidth / 2, nameRoom(el)); }
        setRoom(el.clientWidth - Math.max(full.current, taken) < Math.max(READABLE_SHORT, name.current) ? 'tight' : 'plenty');
        return;
      }
      setRoom(el.clientWidth - taken < Math.max(READABLE, Math.min(el.clientWidth / 2, nameRoom(el))) ? 'crowded' : 'plenty');
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    return () => ro.disconnect();
  }, [row, hasProgress]);
  return room;
}

/**
 * The bar over the board (redrawn in D-132; shared since D-143), in three parts on one line: leave; the level's name
 * with its goal's count on the same line and the bar under them; then Țup cheering, the readings as chips of one height
 * (time, score, hearts; each keeps room for its digits, so the bar never changes width mid-game) and the two keys
 * (sound, pause). Under it, a band of fixed height: the game's own extras, then what a finished run earned (`HudRewards`,
 * from the play screen), and at its end the callout of the moment. On a screen of television size the whole bar is
 * drawn larger (`BIG_SCREEN`, D-176).
 */
export function Hud({ t, title, progress, detail, chips, hearts, best, muted, still, canPause, onPause, onExit, onToggleSound, pauseRef, buddy, extras, extrasLabel, callout }: HudProps) {
  const rewards = useContext(HudRewards);
  // the level's name and its bar take a row of their own under the rest, as wide as the screen, whenever beside the
  // leave key, the readings and the keys they would be left narrower than READABLE (D-178, owner's notes: squeezed
  // between them it was a stub; first with a timer and a score, then on any phone). A phone on its side keeps one line.
  const row = useRef<HTMLDivElement>(null);
  const room = useRoom(row, !!progress);
  const crowded = room === 'crowded';
  const tight = room === 'tight';
  const full = chips.length > 2;
  const pace = title.split(' · ')[1];
  return (
    // a phone on its side has no height to spare: the band stands at the end of the bar's own line there (D-153)
    // (one column that may be narrower than what is in it: the band's callout does not widen the bar past the screen)
    <div className={cn('group/hud relative grid grid-cols-[minmax(0,1fr)] gap-2 px-3 pt-3 pb-2 sm:px-4 short:flex short:items-center short:gap-3 short:pt-2 short:pb-1', BIG_SCREEN)}>
      <div ref={row} className={cn('flex items-center gap-2 sm:gap-3 short:min-w-0 short:flex-1', crowded && 'flex-wrap gap-y-2.5 short:flex-nowrap')}>
        <Button variant="ghost" size="icon" aria-label={canPause ? t.hud.pause : t.hud.exit} onClick={canPause ? onPause : onExit}
          className={cn(BAR_KEY, 'text-muted-foreground hover:text-heading [&_svg]:stroke-[3]')}>
          <X aria-hidden />
        </Button>
        <div data-hud-progress="" className={cn('min-w-0 flex-1 slim:group-has-[[data-callout]]/hud:invisible', crowded && 'order-last basis-full px-1 short:order-none short:basis-auto short:px-0')}>
          {progress ? (
            <ProgressBar value={progress.value} max={progress.max} size="md" aria-label={t.hud.progress}
              label={<span data-hud-name="" className="block truncate text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{title}</span>}
              valueLabel={(
                // (room for the count's digits from the start, so the line never changes as it grows)
                <span data-hud-count="" className="whitespace-nowrap text-heading max-sm:sr-only">
                  <span className={cn('slim:sr-only', tight && 'sr-only')}>{progress.label} </span><span className="inline-block text-right" style={{ minWidth: `${String(progress.max).length}ch` }}>{progress.value}</span> / {progress.max}
                </span>
              )} />
          ) : (
            // (on its own row on a phone: the pace at one end, the record and the count at the other; between the keys both were cut, „Căpșun…”, D-208)
            <div className={cn('grid min-w-0 gap-0.5', crowded && 'flex items-center justify-between gap-3 short:grid short:gap-0.5')}>
              <p className="min-w-0 truncate text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
                {/* („Fără sfârșit · Clasic”: where there is no room for both, the pace alone) */}
                {pace ? <><span className="max-[359px]:hidden short:hidden">{title}</span><span className="hidden max-[359px]:inline short:inline">{pace}</span></> : title}
              </p>
              {/* one line, whatever the width: on a narrow phone the detail gives way first, then the record is cut short
                  (the line wrapped into four lines and pushed the bar's keys down, D-165) */}
              <p className={cn('flex min-w-0 items-center gap-1.5 whitespace-nowrap text-small font-extrabold text-heading [&_svg]:size-5 [&_svg]:shrink-0', crowded && 'shrink-0 short:shrink')}>
                {/* on a phone, either way up, the trophy says „record” and the bare number follows; the words are read out all the same */}
                {/* the record does not tick during the run: short from a thousand up („1,5 K”, D-176), whole when read out */}
                <TrophyIcon /><span className="min-w-0 truncate max-sm:hidden short:hidden"><span aria-hidden>{t.best(formatCount(best ?? 0))}</span><span className="sr-only">{t.best(best ?? 0)}</span></span>
                <span className="shrink-0 tabular-nums sm:hidden short:inline"><span aria-hidden>{formatCount(best ?? 0)}</span><span className="sr-only">{t.best(best ?? 0)}</span></span>
                {detail !== undefined && <><span aria-hidden className="mx-1 shrink-0 text-muted-foreground">·</span><span className="min-w-0 shrink-[100] truncate">{detail}</span></>}
              </p>
            </div>
          )}
        </div>
        {buddy && (
          <Character who={buddy.who ?? 'tup'} size={48} pose={buddy.won ? 'celebrate' : 'idle'} react={buddy.cheers} motion={!still} shadow={false}
            className={cn('-my-2 shrink-0 max-md:hidden', tight && 'hidden')} />
        )}
        <div className={cn('flex shrink-0 items-center gap-[6px] sm:gap-[8px]', crowded && 'ml-auto max-w-full flex-wrap justify-end short:ml-0 short:flex-nowrap')}>
          {chips.map((c) => (
            // (three readings on an upright phone are slimmer, so they stand on the leave key's line and not under it, D-205)
            <Chip key={c.id} tone={c.tone} role={c.role} aria-label={c.ariaLabel} className={cn(full && 'max-[639px]:gap-1 max-[639px]:px-2 max-[639px]:text-[length:min(var(--text-body),5vw)] max-[639px]:[&_svg]:size-5')}>
              {c.icon}
              {c.label && <span className={cn('text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase max-sm:sr-only', tight && 'sr-only')}>{c.label}</span>}
              {/* room for its digits from the start (tabular figures): a score going from 90 to 100 moves nothing */}
              <Reading value={c.value} digits={c.digits} still={still || c.role === 'timer'} />
            </Chip>
          ))}
          {hearts !== undefined && (
            <Chip className={cn('max-sm:hidden', tight && 'hidden')} aria-label={`${hearts} ${t.hud.hearts}`}>
              <HeartIcon /><Reading value={hearts} digits={1} still={still} />
            </Chip>
          )}
          {/* 48 px, as the key that leaves (D-176: at 40 they were under the 44 px a finger needs); 40 on a phone under
              360 px wide, where the bar has no room for more, with a reach of 44 past their faces (they stand 6 apart).
              Their lip's room is taken from above them, so the bar is no taller than the key that leaves */}
          <Button variant="quiet" size="icon" aria-label={muted ? t.hud.soundOn : t.hud.soundOff} aria-pressed={!muted} onClick={onToggleSound} className={cn(BAR_KEY, '-mt-1', SLIM_KEY, full && FULL_KEY)}>
            {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
          </Button>
          <Button ref={pauseRef} variant="quiet" size="icon" aria-label={t.hud.pause} onClick={onPause} disabled={!canPause} className={cn(BAR_KEY, '-mt-1', SLIM_KEY, full && FULL_KEY)}>
            <Pause aria-hidden />
          </Button>
        </div>
      </div>
      {extras !== undefined && (
        // The band keeps its height whether or not anything is in it, so the board under it never moves. It is taller
        // than its pills by their foot and the spring they pop in with, and reaches past its own ends by as much (the
        // first pill pops from the band's very edge, where a scrolling box would cut it, D-154). Its pills scroll sideways
        // on a narrow screen; the callout stands outside that scroll, at the band's end, and takes the room it needs
        // first (D-176: at the end of the scroll it lay past a phone's edge, „Coșul lui So…”), cut short only when
        // longer than the whole band. On a phone on its side the band is a short place at the bar's end with room for one
        // thing: while there is a callout the pills make way for it (D-204: it covered half the combo). On the smaller of
        // those phones there is no such place either: the callout stands where the level's name does, for its moment.
        <div className="group/band -mx-2 -my-1.5 flex h-14 items-center short:w-[176px] short:shrink-0 short:justify-end slim:pointer-events-none slim:absolute slim:top-1 slim:left-16 slim:z-10 slim:h-11 slim:w-40 slim:justify-start">
          <div className="short:group-has-[[data-callout]]/band:hidden slim:hidden flex h-full min-w-0 flex-1 items-center gap-2 overflow-x-auto overflow-y-hidden px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex shrink-0 items-center gap-2 empty:hidden" aria-label={extrasLabel} role="group">{extras}</div>
            {/* what a finished run earned, beside the combo and as the combo is: under the result panel's dimmed screen with
                the rest of the bar (the owner: lifted over that screen, D-169, it sat over the panel) */}
            {rewards !== null && <div className="hidden shrink-0 has-[>:not(:empty)]:flex">{rewards}</div>}
          </div>
          {/* (the message fades as it goes; a new one takes the old one's place at once) */}
          <div className="flex min-w-0 items-center justify-end pr-2 empty:hidden">
            <AnimatePresence>{callout ? <Fragment key="callout">{callout}</Fragment> : null}</AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}

/*
 * Two chips for the row under the bar, the same in every game that has combos or timed power-ups (D-143). Each is a
 * child of the game's own `AnimatePresence` (with `mode="popLayout"` and a key per chip), so it pops in and fades out.
 */

/** The combo's pill: gold, orange from x3, dark red from x4. `label` is the game's wording („Combo x3”). */
export function ComboChip({ combo, label, still, ref }: { combo: number; label: string; still: boolean; ref?: React.Ref<HTMLSpanElement> }) {
  return (
    <motion.span ref={ref} layout={!still}
      initial={still ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ opacity: 0, scale: still ? 1 : 0.6 }}
      transition={still ? { duration: 0.15 } : { type: 'spring', stiffness: 520, damping: 20 }}
      className={cn('inline-flex h-9 shrink-0 items-center rounded-full px-3 text-body font-black tracking-wide',
        combo >= 4 ? [PILL.red, 'shadow-[0_3px_0_color-mix(in_oklab,var(--color-red-700),black_30%)]'] : combo >= 3 ? [PILL.orange, 'shadow-[0_3px_0_var(--color-orange-700)]'] : [PILL.gold, 'shadow-[0_3px_0_var(--color-gold-600)]'])}>
      {label}
    </motion.span>
  );
}

/** A power-up's colours as full class names (so Tailwind sees them): its text, its ring and its soft ground. */
export interface PowerLook { text: string; ring: string; soft: string }

/** An active power-up: its icon in a ring that empties as its time runs out (`left` from 1 to 0), then its name. */
export function PowerChip({ icon, name, left, still, look }: { icon: ReactNode; name: string; left: number; still: boolean; look: PowerLook }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const ending = left < 0.25;
  return (
    <motion.span layout={!still} initial={still ? { opacity: 0 } : { scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: still ? 1 : 0.5 }}
      transition={still ? { duration: 0.15 } : { type: 'spring', stiffness: 500, damping: 18 }}
      className={cn('inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full py-0.5 pr-3 pl-0.5 short:pr-0.5', look.soft, ending && !still && 'animate-pulse')}>
      <span className="relative grid size-9 place-items-center">
        <svg viewBox="0 0 44 44" className={cn('absolute inset-0 size-full -rotate-90', look.ring)} aria-hidden>
          <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" className="stroke-track" />
          <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" stroke="currentColor" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - left)} style={{ transition: still ? undefined : 'stroke-dashoffset 0.2s linear' }} />
        </svg>
        <span className={cn('relative grid place-items-center text-caption font-black [&_svg]:size-4 [&_svg]:stroke-[2.5]', look.text)}>
          {icon}
        </span>
      </span>
      {/* (a phone on its side has room for the signs alone: with the names the second pill was cut at the screen's edge) */}
      <span className={cn('text-small font-extrabold short:sr-only', look.text)}>{name}</span>
    </motion.span>
  );
}
