import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Pause } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { DuelTurn, type Duel } from '@/games/kit/duel';
import { PadWords } from '@/games/kit/padWords';
import type { GameModule } from '@/games/registry';
import { Desk } from '@/platform/audio/player';
import { Done, Frame } from '../Done';
import { End } from '../End';
import { nameIn } from '../Face';
import { createLive } from '../live';
import { LILIES, ROUNDS, SIDES, across, isOver, marksFor, withTurn, type Between, type Match, type Played, type Side } from '../match';
import type { PlayerChoice } from '../Setup';
import type { DuoSound } from '../sound';
import type { Faces } from '../store';
import type { DuoStrings } from '../strings';
import { TurnBar } from '../TurnBar';
import { HELP, atOnce, type TurnRule } from '../turns';
import { Ask } from './Ask';
import { dropPictures } from './ghost';
import { fitMedia } from './media';
import { LINE, boxOf, type Seat } from './seats';
import { createTable, type Table } from './table';
import { turnBack } from './turned';
import { Wait } from './Wait';
import { NO_PINCH, isPlain, unzoom } from './zoom';

/** „Gata!” over both games, with the lilies of each. */
const DONE_MS = 1300;
/** The pond has come up over the games. */
const COVER_MS = 240;
/** Both are ready: a breath, and the 3-2-1. */
const SET_OFF_MS = 350;
/** A game not ready to begin, or a page still enlarged, is looked at again so often, and no more than so many times. */
const LOOK_AGAIN_MS = 100;
const LOOKS = 20;

/** Beside each other, each is heard a little from their own side. */
const PAN = 0.35;
/** Beside each other the keys of the two keep this far from the line between them, so a thumb on one's innermost key is not on the other's (px). */
const SEAM = 22;
/** With help on a shared pace, the lilies open at this much of the points: it is not the course that is made easier for one of the two. */
const HELPED = 0.75;

const NOTHING: Played = { lilies: 1, plain: 1, points: 0, count: 0, row: 0 };
const NOBODY = { left: false, right: false } as const;

export interface BothProps {
  module: GameModule; game: string; rule: TurnRule; match: Match; /** What the next match starts with, for its last page. */ next: Between;
  players: Readonly<Record<Side, PlayerChoice>>; faces: Faces;
  /** The course of the match: both halves are given the same one, round by round. */
  course: number;
  seats: readonly Seat[]; seat: Seat; ghosts: boolean; onSeat(seat: Seat): void; onGhosts(on: boolean): void;
  s: DuoStrings; locale: Locale; still: boolean; coarse: boolean; sound: DuoSound; padWords: string | null; autopilot: boolean;
  /** The last page of the match is up. */
  ended: boolean;
  /** A round has been played by both. */
  onRound(turns: readonly Played[]): void;
  /** Something is asked over the two halves; and how the browser's Back asks it (true: it was already being asked). */
  onAsk(asks: boolean): void; backRef: RefObject<() => boolean>;
  onPicnic(): void; onAgain(): void; onChange(): void; onOther(): void; onLeave(): void;
}

/**
 * A match of „În doi” played by both at once: the screen parted into two halves, each a whole game of its own, with its
 * bar, its keys and its panels, and nothing in the game knows that it is not alone (kit/duel.ts, `Half`). They set off
 * together, share one time, wait together, and end together; whoever is out has a new go at once.
 */
export function Both(props: BothProps) {
  const { seat, ended } = props;
  const root = useRef<HTMLDivElement>(null);
  /** The screen as it is parted now: its size and how the two sit. Nothing is drawn before it is known, for the halves' styles go by it. */
  const [part, setPart] = useState<{ w: number; h: number; seat: Seat } | null>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const read = () => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (!w || !h) return;
      // (beside each other the last page is of them both and takes the whole screen)
      const box = boxOf('left', seat, w, h);
      fitMedia(ended && seat === 'side' ? null : [box.w, box.h]);
      setPart((was) => (was && was.w === w && was.h === h && was.seat === seat ? was : { w, h, seat }));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [seat, ended]);
  useLayoutEffect(() => () => { fitMedia(null); dropPictures(); }, []);
  // (both of them: the page may have been enlarged on the way here, and a browser may enlarge it for reasons of its own)
  useEffect(() => {
    let stop = unzoom();
    const read = () => { if (!isPlain()) { stop(); stop = unzoom(); } };
    window.visualViewport?.addEventListener('resize', read);
    return () => { window.visualViewport?.removeEventListener('resize', read); stop(); };
  }, []);
  return <div ref={root} data-duo-both={seat} className={cn('absolute inset-0 overflow-hidden bg-background', NO_PINCH)}>{part && <Halves {...props} part={part} />}</div>;
}

type Stage = 'wait' | 'play' | 'done';

function Halves({ module, game, rule: whole, match, next, players, faces, course, seats, seat, ghosts, onSeat, onGhosts, s, locale, still, coarse, sound, padWords, autopilot, ended, part, onRound, onAsk, backRef, onPicnic, onAgain, onChange, onOther, onLeave }: BothProps & { part: { w: number; h: number; seat: Seat } }) {
  const rule = useMemo(() => atOnce(whole), [whole]);
  const [stage, setStage] = useState<Stage>('wait');
  const [asks, setAsks] = useState<'pause' | 'leave' | null>(null);
  const [ready, setReady] = useState<Readonly<Record<Side, boolean>>>(NOBODY);
  /** Whose board has nothing more to do while the other's time runs out. */
  const [out, setOut] = useState<Readonly<Record<Side, boolean>>>(NOBODY);
  const [played, setPlayed] = useState<Readonly<Record<Side, Played>> | null>(null);
  const [how, setHow] = useState<Readonly<Record<Side, Element | null>>>({ left: null, right: null });
  const round = match.turns.length / 2;
  /** The round whose games lie under the pond: the next one's come once it has covered the last. */
  const [board, setBoard] = useState(round);
  useEffect(() => {
    if (board === round) return;
    const id = window.setTimeout(() => setBoard(round), COVER_MS);
    return () => window.clearTimeout(id);
  }, [board, round]);

  /* ---------- a round: two games at one table ---------- */

  const [live] = useState(() => ({ left: createLive(), right: createLive() }));
  const [desk] = useState(() => new Desk());
  const start = useRef<Partial<Record<Side, () => void>>>({});
  const seen = useRef({ ghosts, still });
  seen.current = { ghosts, still };
  const hears = useRef<{ over(): void; pad(side: Side, button: string): void }>({ over: () => {}, pad: () => {} });
  const [made, setMade] = useState<{ board: number; table: Table } | null>(null);
  // (a game keeps the table it began at: the next round's games wait for theirs)
  const table = made?.board === board ? made.table : null;
  useLayoutEffect(() => {
    if (board >= ROUNDS) return;
    // (the last round's games have nothing more to begin)
    start.current = {};
    // (the marks of the one who comes second in the match's own count are those of a match a turn further on)
    const own = (side: Side) => rule.marks[players[side].pace].map((mark) => mark * (rule.both === 'one' && players[side].help ? HELPED : 1));
    const marks = (side: Side) => marksFor(side === match.first ? match : withTurn(match, NOTHING), own(side));
    const css = getComputedStyle(document.documentElement);
    const dark = document.documentElement.classList.contains('dark');
    const ink = (name: string) => ({ face: css.getPropertyValue(`--color-${name}-500`).trim(), edge: css.getPropertyValue(`--color-${name}-${dark ? 300 : 700}`).trim(), dark });
    for (const side of SIDES) live[side].reset();
    const table = createTable({
      rule, live, friend: faces, pace: { left: players.left.pace, right: players.right.pace }, marks: { left: marks('left'), right: marks('right') },
      ink: { left: ink('blue'), right: { ...ink('orange'), warm: true } },
      still: () => seen.current.still, ghosts: () => seen.current.ghosts,
      // (across from each other one's left is the other's right, and both halves lie in the middle)
      desk, pan: seat === 'side' ? PAN : 0,
      onLily: (side, n) => sound.bloom(n, side),
      onHeld: (held) => setAsks((was) => (held ? was ?? 'pause' : null)),
      onOut: (side) => setOut((was) => ({ ...was, [side]: true })),
      onOver: () => hears.current.over(),
      onPad: (side, button) => hears.current.pad(side, button),
    });
    setMade({ board, table });
    return () => table.drop();
    // (a round is made once, as it was when the pond closed over the last)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board]);
  hears.current.over = () => {
    if (!table) return;
    setPlayed({ left: table.played('left'), right: table.played('right') });
    setAsks(null);
    setStage('done');
  };
  useEffect(() => {
    if (stage !== 'done' || !played) return;
    const id = window.setTimeout(() => {
      onRound([played[match.first], played[across(match.first)]]);
      setReady(NOBODY);
      setOut(NOBODY);
      setStage('wait');
    }, DONE_MS);
    return () => window.clearTimeout(id);
    // (once, for the round that has just been played)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, played]);

  /* ---------- both are ready ---------- */

  /** The pond has settled: the two may say that they are ready. */
  const [calm, setCalm] = useState(-1);
  /** `on`: what the key was pressed for; a key of the keyboard or a controller turns it about. */
  const nod = (side: Side, on = !ready[side]) => {
    if (calm !== round || stage !== 'wait' || asks) return;
    sound.unlock();
    if (on) sound.call(side); else sound.chosen();
    // (both may press between two drawings of the page: neither's answer is written over the other's)
    setReady((now) => ({ ...now, [side]: on }));
  };
  const both = ready.left && ready.right;
  useEffect(() => {
    if (!both || stage !== 'wait' || asks || !table) return;
    let looks = 0;
    let id = 0;
    const off = () => {
      // (one half would stand still for the whole round, or both be played on an enlarged page)
      const { left, right } = start.current;
      if (!left || !right || (!isPlain() && looks < LOOKS)) { looks++; unzoom(); id = window.setTimeout(off, LOOK_AGAIN_MS); return; }
      setStage('play');
      table.begin();
      left();
      right();
      frame.current?.focus({ preventScroll: true });
    };
    id = window.setTimeout(off, SET_OFF_MS);
    return () => window.clearTimeout(id);
  }, [both, stage, asks, table]);

  /* ---------- the two wait ---------- */

  const hold = () => { if (stage === 'play') table?.hold(); };
  /** A game's own way out: the two are asked, and both games wait meanwhile. */
  const leave = () => { hold(); setAsks('leave'); };
  const go = () => { if (stage === 'play') table?.go(); setAsks(null); };
  useEffect(() => { onAsk(!!asks); }, [asks, onAsk]);
  useEffect(() => { backRef.current = () => { if (asks) return true; if (stage === 'play') { hold(); setAsks('pause'); } else setAsks('leave'); return false; }; });
  // turning the tablet moves both boards under the hands: the games wait until the two sit down again
  const shape = part.w >= part.h;
  const was = useRef(shape);
  useEffect(() => { if (was.current !== shape) { was.current = shape; hold(); } });
  hears.current.pad = (side, button) => {
    if (asks) { if (button === 'b' || button === 'start') go(); else if (button === 'a' && document.activeElement instanceof HTMLButtonElement) document.activeElement.click(); return; }
    if (button === 'a' || button === 'start') nod(side); else if (button === 'b' && stage === 'wait') setAsks('leave');
  };
  // between two rounds each half's own keys say that its child is ready, and Escape asks about leaving
  // (in the play too the pause is asked for here, once for both: a game hears only its own child's keys)
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (asks || ended || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !table) return;
    if (stage === 'play' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) { e.preventDefault(); hold(); return; }
    if (stage !== 'wait') return;
    if (e.key === 'Escape') { setAsks('leave'); return; }
    if ((e.key === ' ' || e.key === 'Enter') && (e.target as Element).closest?.('button')) return;
    for (const side of SIDES) if (table.half[side].mine(e)) { e.preventDefault(); nod(side); }
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  /* ---------- the far half, turned round ---------- */

  const frame = useRef<HTMLDivElement>(null);
  const far = useRef<HTMLDivElement>(null);
  const turned = seat === 'face';
  useLayoutEffect(() => (turned && far.current ? turnBack(far.current) : undefined), [turned, ended]);

  /* ---------- what each game is told ---------- */

  const duelOf = (side: Side): Duel | null => table && {
    ready: (begin) => { start.current[side] = begin; },
    how: how[side],
    bar: <TurnBar key={board} live={live[side]} side={side} faces={faces} s={s} still={still} />,
    half: table.half[side],
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- (a value is made anew only for what a game shows of it)
  const duel = { left: useMemo(() => duelOf('left'), [table, how.left, faces, s, still]), right: useMemo(() => duelOf('right'), [table, how.right, faces, s, still]) };
  const howOf = useMemo(() => ({ left: (el: Element | null) => setHow((now) => ({ ...now, left: el })), right: (el: Element | null) => setHow((now) => ({ ...now, right: el })) }), []);
  // the games speak as they go, each for a child alone at a screen; two at once would talk over one another
  useEffect(() => { for (const line of frame.current?.querySelectorAll('[data-game] > [aria-live]') ?? []) line.setAttribute('aria-live', 'off'); }, [table, how]);

  /* ---------- the last page ---------- */

  // (whoever leaves this page finds the styles of a whole screen, from the first moment of the next)
  const quit = (then: () => void) => () => { fitMedia(null); then(); };
  const end = (twin: boolean) => <End match={match} next={next} game={game} faces={faces} s={s} still={still} twin={twin} onAgain={onAgain} onChange={quit(onChange)} onOther={quit(onOther)} onClose={quit(onLeave)} />;
  if (ended && !turned) return end(false);

  const ask = (twin: boolean) => asks && (
    <Ask what={asks} twin={twin} s={s} still={still} seats={seats} seat={seat} ghosts={ghosts} onSeat={onSeat} onGhosts={onGhosts} onGo={go} onLeave={() => setAsks('leave')} onQuit={quit(onLeave)} />
  );
  return (
    <div ref={frame} tabIndex={-1} className="absolute inset-0 outline-none">
      {SIDES.map((side) => {
        const box = boxOf(side, seat, part.w, part.h);
        return (
          <section key={side} ref={side === 'right' ? far : undefined} aria-label={s.both.half(nameIn(faces, side))} data-half={side}
            className={cn('absolute isolate overflow-hidden [contain:layout_paint]', !turned && (side === 'left' ? '[&_[data-controls]]:pr-(--inset-right)' : '[&_[data-controls]]:pl-(--inset-left)'))}
            // (a half turned round has the screen's edges the other way about; the edge between the two has no notch)
            style={{ left: box.x, top: box.y, width: box.w, height: box.h, rotate: box.turned ? '180deg' : undefined, ...insets(side, seat) }}>
            {ended ? end(side === 'right') : (
              <>
                {table && duel[side] && board < ROUNDS && (
                  <div className="size-full" inert={stage !== 'play' || !!asks}>
                    <DuelTurn.Provider value={duel[side]}>
                      <PadWords.Provider value={padWords}>
                        <module.Game key={board} mode="endless" difficulty={players[side].pace} boosts={players[side].help ? HELP : undefined}
                          // the same course for both: each sees the other on it
                          seed={(course + board * 7919) >>> 0}
                          autopilot={autopilot} locale={locale} className="size-full" onExit={leave} onFinish={(o) => table.finished(side, o)} />
                      </PadWords.Provider>
                    </DuelTurn.Provider>
                  </div>
                )}
                {stage !== 'wait' && <Frame side={side} />}
                {stage === 'play' && out[side] && <Done lilies={live[side].lilies} side={side} s={s} still={still} />}
                {stage === 'done' && played && <Done lilies={Math.min(LILIES, played[side].lilies)} side={side} s={s} still={still} />}
                {stage === 'wait' && (
                  <Wait key={round} side={side} match={match} faces={faces} s={s} still={still} coarse={coarse} sound={sound} how={howOf[side]} ready={ready} onReady={(on) => nod(side, on)}
                    onCalm={() => setCalm(round)} onPicnic={side === 'left' ? onPicnic : undefined} onClose={() => setAsks('leave')} asleep={!!asks} />
                )}
                {turned && ask(side === 'right')}
              </>
            )}
          </section>
        );
      })}
      <div aria-hidden className="pointer-events-none absolute z-20 bg-card" style={turned ? { left: 0, right: 0, top: `calc(50% - ${LINE / 2}px)`, height: LINE } : { top: 0, bottom: 0, left: `calc(50% - ${LINE / 2}px)`, width: LINE }} />
      {/* one pause for the two, on the line between them, where neither's hand rests: at its top beside each other, at its end across from each other */}
      {stage === 'play' && (
        <Button variant="quiet" size="icon" aria-label={s.both.paused} data-duo-pause="" onClick={hold} inert={!!asks}
          style={turned ? { top: 'calc(50% - 26px)', left: 'max(10px, env(safe-area-inset-left, 0px))' } : { left: 'calc(50% - 26px)', top: 'max(10px, env(safe-area-inset-top, 0px))' }}
          className="absolute z-30 size-[52px] [&_svg]:size-[24px] [&_svg]:stroke-[3]"><Pause aria-hidden /></Button>
      )}
      {!turned && ask(false)}
      {/* one voice for the two halves */}
      <p role="status" className="sr-only">{isOver(match) || stage === 'play' ? '' : ready.left !== ready.right ? s.both.waits(nameIn(faces, ready.left ? 'right' : 'left')) : ''}</p>
    </div>
  );
}

/** The screen's own insets (a notch, the bar at its foot) as each half has them (media.ts). */
function insets(side: Side, seat: Seat): CSSProperties {
  const env = (edge: string) => `env(safe-area-inset-${edge}, 0px)`;
  const none = '0px';
  const seam = `${SEAM}px`;
  const edges = seat === 'side'
    ? (side === 'left' ? { top: env('top'), bottom: env('bottom'), left: env('left'), right: seam } : { top: env('top'), bottom: env('bottom'), left: seam, right: env('right') })
    : (side === 'left' ? { top: none, bottom: env('bottom'), left: env('left'), right: env('right') } : { top: none, bottom: env('top'), left: env('right'), right: env('left') });
  return Object.fromEntries(Object.entries(edges).map(([edge, value]) => [`--inset-${edge}`, value]));
}
