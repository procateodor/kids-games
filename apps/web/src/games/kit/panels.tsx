import { useContext, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import { Lock } from 'lucide-react';
import { StarIcon, TargetIcon, TrophyIcon, cn, type CharacterId, type LevelStat, type Pose } from '@poiana/ui';
import { selectGameTotals, useGamification } from '@/platform/gamification';
import { BoostShop, ShopGame, SpareChip, useShopStart, type BoostOffer } from './BoostShop';
import { ComboChip, Hud, PowerChip, scoreChip, timeChip, type HudChip, type HudProps, type PowerLook } from './Hud';
import {
  GoalTile, IntroButtons, IntroFrame, IntroHeader, IntroTip, KeysHint, ResultEndless, ResultLost, ResultWon, StarRows, bestLine,
  type IntroLine, type KeyCaps,
} from './Overlays';
import type { ShellStrings } from './strings';
import { useVoice } from './voice';
import type { BoostKind, GameOutcome, Locale, Text } from './types';

/*
 * The start panel, the result and the bar as most games fill them (D-183): the kit's parts (Overlays.tsx, Hud.tsx)
 * put together once, for a game whose levels have a unit, a number, a name and perhaps a tip, whose endless mode has a
 * difficulty and a record, and whose bar shows the time, lives, the score, a combo and the powers in use. A game with
 * a panel of its own shape still builds it from the parts, as the Dash does.
 */

/** A level as the panels need it. */
export interface LevelInfo { unit: number; index: number; boss?: boolean; title: Text; tip?: Text }

export interface StandardIntroProps {
  t: ShellStrings;
  locale: Locale;
  title: string;
  /** Adventure: the level, what it asks (a line each, with its sign) and what each star asks. */
  level?: LevelInfo;
  goals?: IntroLine[];
  stars?: string[];
  /** Endless: what the difficulty changes, and the record. */
  about?: string;
  best?: number;
  coarse: boolean;
  controls: { touch: string; keys: string; caps: readonly KeyCaps[] };
  /** The friend who greets: Țup, unless the game is another friend's. */
  who?: CharacterId;
  /** Endless: the boosts on sale (D-174). */
  boosts?: readonly BoostOffer[];
  /** Under the goal and the tip: a choice of the game's own (`LookPicker`). */
  extra?: ReactNode;
  /** For a game of those who cannot read yet: the title, the goal and the tip are read aloud (kit/voice.tsx, D-207). */
  aloud?: boolean;
  onStart(): void;
  onExit(): void;
}

/** Before the start: the level with its goal, its tip and its star rules; in endless the difficulty, the record and the shop. */
export function StandardIntro({ t, locale, title, level, goals, stars, about, best, coarse, controls, who, boosts, extra, aloud = false, onStart, onExit }: StandardIntroProps) {
  const id = useId();
  const start = useShopStart(boosts, onStart);
  const shop = useContext(ShopGame) !== null && !!boosts?.length;
  const tip = level?.tip?.[locale];
  useVoice([/[.!?]$/.test(title) ? title : `${title}.`, ...(goals ?? []).map((g) => (typeof g.text === 'string' ? g.text : '')), tip ?? ''].filter(Boolean).join(' '), aloud, locale);
  return (
    <IntroFrame labelledBy={id} shop={shop} foot={<IntroButtons t={t} onStart={start} onExit={onExit} />}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 short:gap-2">
        <IntroHeader id={id} eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless} badge={level?.boss ? t.boss : undefined} title={title} who={who} />
        <GoalTile lines={level ? (goals ?? []) : [
          { icon: <TargetIcon />, text: about ?? null },
          { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
        ]} />
        {tip && <IntroTip>{tip}</IntroTip>}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 short:gap-2">
        {/* (a game's looks or its camp, after what to do: before it, on a small phone, the goal was a scroll away; on a phone
            on its side the second column has the room) */}
        {extra}
        {level && stars && <StarRows title={t.starsTitle} lines={stars} />}
        {shop && <BoostShop t={t} offers={boosts!} />}
        <KeysHint coarse={coarse} {...controls} />
      </div>
    </IntroFrame>
  );
}

export interface StandardResultProps {
  t: ShellStrings;
  outcome: GameOutcome;
  title: string;
  /** A won level: what it brings, or what comes next (a line of its own). */
  news?: string;
  /** The star rules, the list the start panel shows (`stars`): a won level's card names the first one missed. */
  rules?: string[];
  boss?: boolean;
  /** Endless: the small line under the heading (the mode and the difficulty). */
  subtitle?: string;
  best: number;
  still: boolean;
  /** How far the goal got (a lost level shows it). */
  goal: { value: number; max: number; label: string } | null;
  /** A lost level: what happened, its small sign, a line of advice and how the friend takes it. */
  lost: { heading: string; hint: string; icon: ReactNode; pose?: Pose; more?: { label: string; leading?: ReactNode; onPress(): void } };
  /** A won level: a third number after the score and the XP. */
  extra?: LevelStat;
  who?: CharacterId;
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
  onExit(): void;
}

/** The card's rules after a run that was given more moves: what it spared was not its own, and the last rule says so. */
export const cardRules = (t: ShellStrings, rules: string[] | undefined, helped = false): string[] | undefined =>
  helped && rules ? rules.map((r, i) => (i === 2 ? t.starUnhelped(r) : r)) : rules;

/** The end of a run: a level won, a level lost, or an endless run over. */
export function StandardResult({ t, outcome, title, news, rules, boss, subtitle, best, still, goal, lost, extra, who, hasNext, onNext, onRetry, onExit }: StandardResultProps) {
  if (outcome.mode === 'adventure' && outcome.won) {
    return <ResultWon t={t} title={title} news={news} boss={!!boss} stars={outcome.stars} rules={rules} kept={outcome.kept} score={outcome.score} xp={outcome.xp} extra={extra} still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />;
  }
  if (outcome.mode === 'adventure') {
    return <ResultLost t={t} title={title} heading={lost.heading} icon={lost.icon} hint={lost.hint} who={who} pose={lost.pose ?? 'sad'} score={outcome.score} goal={goal} still={still} more={lost.more} onRetry={onRetry} onExit={onExit} />;
  }
  return <ResultEndless t={t} subtitle={subtitle} why={outcome.cause && lost.heading} stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} who={who} still={still} onRetry={onRetry} onExit={onExit} />;
}

/* ---------------- the bar ---------------- */

/** The bar's readings as most games have them. */
export interface StandardHudState {
  score: number;
  goal: { value: number; max: number; label: string } | null;
  /** Seconds left, or null when the run has no clock. */
  timeLeft: number | null;
  /** The multiplier the run is on (0 or 1: none). */
  combo: number;
  /** Lives of the game's own (balls, tries), or null where it has none. */
  lives: number | null;
  /** One more chance still held (D-174). */
  spare: number;
  /** The powers in use: the key of each in the game's own table, and the share of its time left. */
  powers: ReadonlyArray<{ id: string; left: number }>;
  /** Endless: a short reading after the record. */
  detail?: string;
}

export const EMPTY_STANDARD_HUD: StandardHudState = { score: 0, goal: null, timeLeft: null, combo: 0, lives: null, spare: 0, powers: [] };

export function sameStandardHud(a: StandardHudState, b: StandardHudState): boolean {
  if (a.score !== b.score || a.combo !== b.combo || a.timeLeft !== b.timeLeft || a.lives !== b.lives || a.spare !== b.spare || a.detail !== b.detail) return false;
  if ((a.goal?.value ?? -1) !== (b.goal?.value ?? -1) || (a.goal?.max ?? -1) !== (b.goal?.max ?? -1) || a.goal?.label !== b.goal?.label) return false;
  if (a.powers.length !== b.powers.length) return false;
  return a.powers.every((p, i) => p.id === b.powers[i]!.id && Math.abs(p.left - b.powers[i]!.left) < 0.01);
}

/** The bar once a run is over: no combo, no powers. */
export const settledStandardHud = (h: StandardHudState): StandardHudState => ({ ...h, combo: 0, powers: [] });

export interface StandardHudProps extends Omit<HudProps, 'progress' | 'chips' | 'extras' | 'detail'> {
  hud: StandardHudState;
  /** The combo's wording („Combo x3”). */
  combo?: (n: number) => string;
  /** The game's lives: their sign and their name for a screen reader („mingi”). */
  lives?: { icon: ReactNode; label: string };
  /** The powers the game has, by key: each one's sign, name and colours. */
  powers?: Record<string, { icon: ReactNode; name: string; look: PowerLook }>;
  /** The name of the spare held (the boost of one more chance), and which boost's token it shows. */
  spare?: { name: string; kind?: BoostKind };
  /** Chips of the game's own, before the score. */
  moreChips?: HudChip[];
}

/** The kit's bar with the usual readings: the time, the lives, the score; under it the combo, the powers in use and a spare held. */
export function StandardHud({ hud, combo, lives, powers, spare, moreChips, t, still, ...bar }: StandardHudProps) {
  return (
    <Hud t={t} still={still} {...bar}
      progress={hud.goal}
      detail={hud.detail}
      chips={[
        ...(hud.timeLeft !== null ? [timeChip(t, hud.timeLeft)] : []),
        ...(lives && hud.lives !== null ? [{ id: 'lives', icon: lives.icon, value: hud.lives, digits: 1, ariaLabel: `${hud.lives} ${lives.label}`, tone: hud.lives <= 1 ? 'alert' : 'plain' } satisfies HudChip] : []),
        ...(moreChips ?? []),
        scoreChip(t, hud.score),
      ]}
      extras={(
        <AnimatePresence initial={false} mode="popLayout">
          {combo && hud.combo > 1 && <ComboChip key={`combo-${hud.combo}`} combo={hud.combo} label={combo(hud.combo)} still={still} />}
          {powers && hud.powers.map((p) => {
            const look = powers[p.id];
            return look ? <PowerChip key={p.id} icon={look.icon} name={look.name} left={p.left} still={still} look={look.look} /> : null;
          })}
          {spare && hud.spare > 0 && <SpareChip key="spare" name={spare.name} still={still} kind={spare.kind} count={hud.spare} />}
        </AnimatePresence>
      )} />
  );
}

/* ---------------- a look to play with, won by playing ---------------- */

/** A look of the game's own (a ball, a paddle, a colour scheme): its name and the stars of the game's adventure that open it. */
export interface Look { id: string; name: Text; stars: number }

/** The look chosen in each game for this visit. Kept in memory only: nothing new is stored on the device. */
const chosen = new Map<string, string>();

/**
 * The looks a child has opened in a game and the one in use (D-183). A look opens with the stars won in that game's
 * adventure, never with gems or money, and stays open. Until the child picks one, the newest look opened is in use.
 */
export function useLook(gameId: string, looks: readonly Look[]): { look: string; stars: number; open(id: string): boolean; pick(id: string): void } {
  const stars = useGamification((d) => selectGameTotals(d, gameId).stars);
  const [, bump] = useState(0);
  const open = (id: string) => (looks.find((l) => l.id === id)?.stars ?? Infinity) <= stars;
  const picked = chosen.get(gameId);
  let look = picked && open(picked) ? picked : '';
  if (!look) for (const l of looks) if (l.stars <= stars) look = l.id;
  return { look: look || looks[0]!.id, stars, open, pick: (id) => { if (open(id)) { chosen.set(gameId, id); bump((n) => n + 1); } } };
}

export interface LookPickerProps {
  title: string;
  locale: Locale;
  looks: readonly Look[];
  look: string;
  /** The stars won so far in the game. */
  stars: number;
  /** A look's small picture on its key. */
  swatch(id: string): ReactNode;
  /** What a closed look says („Se deschide la 12 stele”). */
  locked(stars: number): string;
  onPick(id: string): void;
}

/**
 * The looks as keys in a row, one of them chosen (a group of radio buttons: Tab comes to the chosen one, the arrows
 * move the choice among the open ones). A closed look shows a lock and the stars it asks for, and is read out with them.
 */
export function LookPicker({ title, locale, looks, look, stars, swatch, locked, onPick }: LookPickerProps) {
  const id = useId();
  const keys = useRef<Array<HTMLButtonElement | null>>([]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    for (let n = 1; n <= looks.length; n++) {
      const to = (i + step * n + looks.length * n) % looks.length;
      if (looks[to]!.stars > stars) continue;
      onPick(looks[to]!.id);
      keys.current[to]?.focus({ preventScroll: true });
      return;
    }
  };
  return (
    <div className="grid gap-2 short:hidden">
      <p id={id} className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{title}</p>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
        {looks.map((l, i) => {
          const on = l.id === look;
          const shut = l.stars > stars;
          return (
            <button key={l.id} ref={(el) => { keys.current[i] = el; }} type="button" role="radio" aria-checked={on} aria-disabled={shut || undefined}
              aria-label={shut ? `${l.name[locale]}. ${locked(l.stars)}` : l.name[locale]} title={l.name[locale]}
              tabIndex={on ? 0 : -1} data-look={l.id} onClick={() => { if (!shut) onPick(l.id); }} onKeyDown={(e) => onKey(e, i)}
              className={cn('relative grid size-14 shrink-0 place-items-center rounded-2xl border-2 border-b-4 transition-[background-color,border-color,translate] duration-150 ease-out',
                shut ? 'cursor-default border-border bg-muted' : 'cursor-pointer active:translate-y-0.5 active:border-b-2',
                on ? 'border-blue-300 bg-info-soft' : !shut && 'border-border-strong bg-card hover:bg-muted')}>
              <span aria-hidden className={cn('pointer-events-none grid size-9 place-items-center [&>svg]:size-9', shut && 'opacity-35 grayscale')}>{swatch(l.id)}</span>
              {shut && (
                <span aria-hidden className="absolute -right-1.5 -bottom-2 inline-flex h-5 items-center gap-0.5 rounded-full bg-card px-1 text-[0.6875rem] leading-none font-black text-heading shadow-[0_0_0_2px_var(--border)] [&_svg]:size-3">
                  <Lock className="stroke-[3] text-muted-foreground" />{l.stars}<StarIcon />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
