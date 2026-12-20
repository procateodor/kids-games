import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowUp, Trophy } from 'lucide-react';
import { Button, Character, cn, Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle, FinishIcon, LearningPath, StarIcon, TrophyIcon, type CharacterId, type PathNodeState, type Pose, UnitBanner } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { SNAKE_LEVELS, SNAKE_TITLE, SNAKE_UNITS, type Difficulty } from '@/games/snake';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GamesFrame } from './Frame';
import { EndlessCard } from './SnakeParts';
import { GAMES_STRINGS } from './strings';
import { GAMES_PATH, UNIT_TONES, playEndlessPath, playLevelPath, snakeProgress, unitItems } from './snake';

/*
 * `/jocuri/sarpele/`, Snake's page (D-128): its name, how far the child is (levels, stars, record), then the level path
 * laid out as Duolingo's learn page: a header right over the levels, pinned at the top while they scroll (the way back,
 * the game and the unit in view, in that unit's colour; it changes as the next unit's name comes up under it), and the
 * three units, each named between two lines, a boss at the end of each. The endless mode leads the right-hand panel (over the path on a phone and a tablet), then the games' own
 * cards: the league in short, today's quests and the day.
 */
/**
 * How each level looked the last time this page showed the path, in memory for this visit to the site only (nothing is
 * stored): a level finished on the play screen is done by the time the path comes back, so the path is told which ones
 * changed and pops their sign as it appears. The first showing pops nothing.
 */
let lastShown: Map<string, PathNodeState> | null = null;
const isDone = (st: PathNodeState) => st === 'completed' || st === 'perfect';

/** The levels that became done (or perfect) since the path was last shown. */
function useJustDone(states: Map<string, PathNodeState>): Set<string> {
  const [just] = useState(() => {
    const before = lastShown;
    if (!before) return new Set<string>();
    return new Set([...states].filter(([id, st]) => isDone(st) && before.get(id) !== st).map(([id]) => id));
  });
  useEffect(() => { lastShown = states; }, [states]);
  return just;
}

export function GameSnake() {
  const { t } = useTranslation('shell');
  const locale = useSettings((s) => s.locale) as Locale;
  useDocumentTitle(t('seo.game', { title: SNAKE_TITLE[locale] }));
  useLibraryPage();
  useGamificationSync();
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const navigate = useNavigate();
  const s = GAMES_STRINGS[locale];
  const p = snakeProgress(data);
  const play = (d: Difficulty) => navigate(playEndlessPath(d));
  const units = useRef<Array<HTMLDivElement | null>>([]);
  const banner = useRef<HTMLDivElement>(null);
  const unit = useUnitInView(units, banner);
  const shown = SNAKE_UNITS[unit] ?? SNAKE_UNITS[0]!;
  const unitsItems = SNAKE_UNITS.map((u) => unitItems(data, u.unit, locale));
  const states = new Map(unitsItems.flat().map((i) => [i.id, i.state] as const));
  const justDone = useJustDone(useStableMap(states));
  // a level just finished pops as the path comes back: bring it to the middle of the screen first, so the child sees it
  useEffect(() => {
    const first = [...justDone][0];
    if (!first) return;
    document.querySelector(`[data-path-id="${first}"]`)?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    // once, as the page arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [guide, setGuide] = useState(false);

  return (
    <GamesFrame titleId="game-title" page="games" data={data} now={now} locale={locale} still={still}
      asideTop={<EndlessCard locale={locale} onPlay={play} className="max-lg:hidden" />}>
      <header className="grid gap-2">
        <h1 id="game-title" tabIndex={-1} className="text-display font-black text-heading outline-none">{SNAKE_TITLE[locale]}</h1>
        <p className="max-w-prose text-body-lg text-muted-foreground">{s.game.lead}</p>
      </header>
      <section aria-labelledby="progress-title" className="grid gap-3">
        <h2 id="progress-title" className="sr-only">{s.game.progress}</h2>
        <dl className="grid grid-cols-3 gap-3">
          <Fact icon={<FinishIcon />} label={s.game.levels} value={`${p.done}/${p.total}`} />
          <Fact icon={<StarIcon />} label={s.game.stars} value={`${p.stars}/${p.maxStars}`} />
          <Fact icon={<TrophyIcon />} label={s.game.best} value={p.best.toLocaleString(locale === 'ro' ? 'ro-RO' : 'en-GB')} />
        </dl>
      </section>
      <div className="grid gap-12">
        {/* pinned over the levels while they scroll, across the whole column; it shows the unit under it */}
        <div ref={banner} className="sticky top-16 z-20 before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-background lg:top-4">
        <UnitBanner
          compact
          bright
          eyebrow={`${SNAKE_TITLE[locale]} · ${s.unit(shown.unit)}`}
          title={shown.title[locale]}
          tone={UNIT_TONES[shown.unit]}
          leading={(
            <Link to={GAMES_PATH} aria-label={s.game.back} className="relative grid shrink-0 place-items-center rounded-md opacity-80 transition-opacity before:absolute before:-inset-2.5 hover:opacity-100 [&_svg]:size-5 [&_svg]:stroke-[3]">
              <ArrowLeft aria-hidden />
            </Link>
          )}
          onGuidebook={() => setGuide(true)}
          guidebookLabel={s.game.guide}
          className="mb-0"
        />
        </div>
        <div className="mx-auto grid w-full max-w-md gap-12">
        {SNAKE_UNITS.map((u, k) => {
          const levels = SNAKE_LEVELS.filter((l) => l.unit === u.unit);
          const items = (unitsItems[k] ?? []).map((i) => (justDone.has(i.id) ? { ...i, justDone: true } : i));
          const friends = UNIT_FRIENDS[k % UNIT_FRIENDS.length]!;
          const open = items.some((i) => i.state !== 'locked');
          return (
            <div key={u.unit} ref={(el) => { units.current[k] = el; }} className="relative">
            {friends.map((f) => <PathFriend key={f.who} {...f} open={open} still={still} />)}
            <LearningPath
              header="divider"
              unit={{ eyebrow: s.unit(u.unit), title: u.title[locale], tone: UNIT_TONES[u.unit] }}
              items={items}
              labels={s.path}
              levelText={(i, n) => `${levels[i - 1]?.boss ? s.boss : s.level(i, n)} · ${levels[i - 1]?.goal[locale] ?? ''}`}
              onStart={(id) => navigate(playLevelPath(id))}
            />
            </div>
          );
        })}
        </div>
      </div>
      {/* after the levels: the endless mode, then a way back up (it shows once the page has scrolled) */}
      <EndlessCard locale={locale} onPlay={play} />
      <BackToTop label={s.game.top} still={still} />
      <UnitGuide open={guide} onOpenChange={setGuide} unit={shown} locale={locale} />
    </GamesFrame>
  );
}

/** A round key pinned at the bottom right of the column, once the page has scrolled well down: back to the top. */
function BackToTop({ label, still }: { label: string; still: boolean }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const read = () => setShown(window.scrollY > 600);
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, []);
  return (
    <div className={cn('sticky bottom-24 z-20 justify-self-end transition-opacity duration-200 lg:bottom-6', shown ? 'opacity-100' : 'pointer-events-none opacity-0')}>
      <Button variant="quiet" size="icon" aria-label={label} tabIndex={shown ? undefined : -1} aria-hidden={shown ? undefined : true}
        onClick={() => window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' })}>
        <ArrowUp aria-hidden />
      </Button>
    </div>
  );
}

/**
 * Friends at every turn of each unit's path, as Duolingo sets its characters beside the trail: the path swings right
 * (round the third level) then left (round the seventh), so one friend stands on the left of the first turn and one on
 * the right of the second. A unit not open yet shows its friends greyed and still; a tap makes an open one hop.
 */
type Friend = { who: CharacterId; pose: Pose; side: 'left' | 'right'; top: string };
const UNIT_FRIENDS: ReadonlyArray<readonly [Friend, Friend]> = [
  [{ who: 'tup', pose: 'wave', side: 'left', top: '16%' }, { who: 'oac', pose: 'cheer', side: 'right', top: '64%' }],
  [{ who: 'martinel', pose: 'point', side: 'left', top: '16%' }, { who: 'mimi', pose: 'talk', side: 'right', top: '64%' }],
  [{ who: 'ilinca', pose: 'think', side: 'left', top: '16%' }, { who: 'sori', pose: 'celebrate', side: 'right', top: '64%' }],
];

function PathFriend({ who, pose, side, top, open, still }: { who: CharacterId; pose: Pose; side: 'left' | 'right'; top: string; open: boolean; still: boolean }) {
  const [hops, setHops] = useState(0);
  return (
    // a pointer's extra on a picture hidden from assistive tech: nothing is reachable only this way
     
    <div aria-hidden onClick={open ? () => setHops((n) => n + 1) : undefined}
      className={cn('absolute z-0 w-28 sm:w-32', side === 'left' ? '-left-2 sm:-left-6' : '-right-2 sm:-right-6', open ? 'cursor-pointer' : 'opacity-50 grayscale')}
      style={{ top }}>
      <Character who={who} pose={open ? pose : 'idle'} size={128} motion={open && !still} react={hops} flip={side === 'right'} className="h-auto w-full" />
    </div>
  );
}

/** The unit's guide (the header's „Ghid”): what the unit is about and each of its levels with its goal. */
function UnitGuide({ open, onOpenChange, unit, locale }: {
  open: boolean; onOpenChange(open: boolean): void; unit: (typeof SNAKE_UNITS)[number]; locale: Locale;
}) {
  const s = GAMES_STRINGS[locale];
  const levels = SNAKE_LEVELS.filter((l) => l.unit === unit.unit);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={s.chest.close}>
        <DialogHeader>
          <p className="text-caption font-extrabold uppercase tracking-[0.08em] text-muted-foreground">{SNAKE_TITLE[locale]} · {s.unit(unit.unit)}</p>
          <DialogTitle>{unit.title[locale]}</DialogTitle>
          <DialogDescription>{unit.about[locale]}</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-3">
          <h3 className="text-body font-extrabold text-heading">{s.game.guideLevels}</h3>
          <ol className="grid gap-2">
            {levels.map((l) => (
              <li key={l.id} className="flex items-start gap-3 rounded-xl bg-muted p-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-small font-black tabular-nums text-heading [&_svg]:size-4">
                  {l.boss ? <Trophy aria-hidden className="text-gold-600" /> : l.index}
                </span>
                <span className="grid gap-0.5">
                  <span className="text-body font-extrabold text-heading">{l.boss ? `${s.boss} · ` : ''}{l.title[locale]}</span>
                  <span className="text-small text-muted-foreground">{l.goal[locale]}</span>
                </span>
              </li>
            ))}
          </ol>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** One number of the progress: its icon and name over the value. */
function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="slab-border grid gap-1 rounded-2xl bg-card p-3 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
      <dt className="flex items-center gap-2 text-small font-extrabold max-sm:flex-col max-sm:items-start max-sm:gap-1 text-muted-foreground [&_svg]:size-6 [&_svg]:shrink-0">{icon}{label}</dt>
      <dd className="text-h3 font-black tabular-nums text-heading">{value}</dd>
    </div>
  );
}

/**
 * Which unit the pinned header shows: the last whose name has come up to just under it (the first before any has).
 * Read on scroll, once a frame.
 */
function useUnitInView(units: { current: Array<HTMLElement | null> }, banner: { current: HTMLElement | null }): number {
  const [at, setAt] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      // a unit takes the header once its name has come up to just under it
      const line = (banner.current?.getBoundingClientRect().bottom ?? 120) + 48;
      let k = 0;
      units.current.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) k = i; });
      setAt(k);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, [units, banner]);
  return at;
}

/** The same Map while its entries stay the same, so an effect keyed on it runs only when a level's state changes. */
function useStableMap<K, V>(next: Map<K, V>): Map<K, V> {
  const [held, setHeld] = useState(next);
  const same = held.size === next.size && [...next].every(([k, v]) => held.get(k) === v);
  if (!same) setHeld(next);
  return same ? held : next;
}
