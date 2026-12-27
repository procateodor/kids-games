import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { Button, Character, cn } from '@poiana/ui';
import type { GameModule } from '@/games/registry';
import { useSpeech } from '@/platform/audio/useSpeech';
import { selectAutoHints, useSettings } from '@/platform/settings/settingsStore';
import { readPad } from '../gamepad';
import { stage } from '../stage';
import type { Locale } from '../types';
import { useCoarsePointer } from '../useCoarsePointer';
import { whole } from '../whole';
import { askDrawn } from './drawn';
import type { FilmOf } from './film';
import { Hand } from './Film';
import { filming, friendOf, noteTip, tipNow } from './now';
import { Stuck, type HelpStep } from './stuck';
import { askTips, wordsOf } from './tips';
import type { Feed, Friend as Knows, Gesture, Point, Showing, Tips } from './types';
import { FRIEND_WORDS } from './words';

export interface FriendProps {
  load: NonNullable<GameModule['friend']>;
  gameId: string;
  /** The level played; none in an endless run. */
  levelId?: string;
  /** How often it was tried without a win. */
  tries: number;
  /** An endless run's record: past it the friend is quiet, the run is the child's own. */
  best?: number;
  locale: Locale;
  still: boolean;
}

/** How often the board is looked at between two things that happen on it. */
const LOOK_MS = 250;
/** The friend waits behind a card (a pause, a loss): his light lay across its keys, and „Arată-mi” stood over it and did nothing. */
const UNDER_CARDS = '[body:has([data-scrim])_&]:invisible';
/** One gesture of the hand: it comes, presses, moves, goes. */
const COME_MS = 260;
const PRESS_MS = 900;
const DRAG_MS = 800;
const GO_MS = 220;

/** The tip given last in each game, so that none is given twice running. */
const lastTip = new Map<string, string>();
/** How long this child thinks before a move, by game, for as long as the page is open (kit/friend/stuck.ts). */
const thinks = new Map<string, number>();
/** Begins afresh (tests). */
export const forgetTips = (): void => { lastTip.clear(); thinks.clear(); };

/**
 * The friend who helps a child who is stuck (D-274): it hears the run on the screen (kit/stage.ts), measures how long the
 * game has waited for the child (kit/friend/stuck.ts) and lets the help come a step at a time: a light on the board, one line in
 * the band under the bar, and then the hand that does it once. It comes from outside the game and after it, costs nothing,
 * and goes away with one press. It is mounted by the play screen alone, never in „În doi”.
 */
export default function Friend(props: FriendProps) {
  const [knows, setKnows] = useState<Knows | null>(null);
  const { load } = props;
  useEffect(() => {
    let on = true;
    void friendOf(load).then((f) => { if (on && f) setKnows(() => f); });
    return () => { on = false; };
  }, [load]);
  return knows && <Helper {...props} knows={knows} />;
}

const boardBox = () => document.querySelector<HTMLElement>('[data-game] [data-board-box]');
const same = (a: readonly Point[] | null, b: readonly Point[] | null) => a === b || JSON.stringify(a) === JSON.stringify(b);

function Helper({ knows: F, gameId, levelId, tries, best = 0, locale, still }: FriendProps & { knows: Knows }) {
  const coarse = useCoarsePointer();
  const classroom = useSettings((s) => s.classroomMode);
  const much = useSettings(selectAutoHints);
  const [tip, setTip] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  const [lit, setLit] = useState<readonly Point[] | null>(null);
  const [hand, setHand] = useState<{ gestures: readonly Gesture[]; done(): void } | null>(null);
  const tips = useRef<Tips>({});
  const w = FRIEND_WORDS[locale];
  // what the loop's hooks read as it is now
  const now = useRef({ tries, coarse, best });
  useEffect(() => { now.current = { tries, coarse, best }; });
  useEffect(() => {
    if (F.tips) tips.current = F.tips[locale];
    else if (F.tip) void askTips(locale).then((t) => { tips.current = t; });
  }, [F, locale]);

  const act = useRef<{ hide(): void; show(): void }>({ hide: () => {}, show: () => {} });

  useEffect(() => {
    let run: unknown = null;
    let stuck = new Stuck();
    let since = 0;
    let told = false;
    let toldFree = false;
    let filmed = false;
    /** What was shown stays lit until the child has done it. */
    let kept: readonly Point[] | null = null;
    let showing = false;
    let at: HelpStep = 0;
    const waits = (s: unknown) => !!F.waits?.(s);
    const light = (p: readonly Point[] | null) => setLit((was) => (same(was, p) ? was : p));
    const clear = () => { kept = null; light(null); setTip(null); setOffer(false); at = 0; stage.step = 0; };
    const fresh = (s: unknown) => {
      if (run) thinks.set(gameId, stuck.own);
      run = s;
      stuck = new Stuck({ rules: F.rules, amount: much ? 'much' : 'little', losses: now.current.tries, own: thinks.get(gameId) });
      told = toldFree = filmed = false;
      since = 0;
      noteTip(null);
      clear();
      F.begin?.(s);
    };
    const feed: Feed = {
      near: () => { stuck.near(); kept = null; },
      did: () => { stuck.did(); kept = null; },
      busy: () => stuck.busy(),
      wrong: (what) => stuck.wrong(what),
    };
    const canShow = (s: unknown) => !!F.show && !F.ownKey && (F.can?.(s) ?? true);
    const look = (s: unknown) => {
      if (showing) return;
      const { score = 0, status } = s as { score?: number; status?: string };
      const past = now.current.best > 0 && score > now.current.best;
      const most: HelpStep = status !== 'playing' || past ? 0 : classroom ? 1 : 3;
      const step = Math.min(most, stuck.step) as HelpStep;
      stage.step = step;
      if (step < at || step === 0) { if (step < 2) { setTip(null); setOffer(false); } }
      at = step;
      const box = boardBox();
      if (status !== 'playing') kept = null;
      // (while things fall into place nothing is where it will be: the light waits with the child)
      if (kept) light(kept);
      else if (step >= 1 && typeof F.sign === 'function' && box) { if (!F.waits || waits(s)) light(F.sign(s, box, stage.layout)); }
      else light(null);
      if (now.current.tries > 0 && !F.film && !tipNow() && waits(s)) {
        noteTip(F.tip?.(s) ?? null);
        // (its picture is on the card if this run is lost too: it is here before the card)
        if (tipNow()) void askDrawn();
      }
      if (step < 2 || !waits(s)) return;
      const say = (key: string | null | undefined) => {
        const words = key && lastTip.get(gameId) !== key ? wordsOf(tips.current[key], readPad() ? 'pad' : now.current.coarse ? 'touch' : 'keys') : null;
        if (!key || !words) return;
        lastTip.set(gameId, key);
        noteTip(key);
        setTip(words);
      };
      if (!told) { told = true; say(F.tip?.(s)); }
      if (step === 3 && F.ownKey && !toldFree) { toldFree = true; say(F.tip?.(s)); }
      setOffer(step === 3 && canShow(s));
    };
    const hide = () => { stuck.passed(2); clear(); };
    const show = () => {
      const s = stage.run?.state();
      const box = boardBox();
      if (showing || !F.show || !box || !s || !stage.run?.live()) return;
      showing = stage.hold = true;
      setOffer(false);
      setTip(null);
      const end = (what: Showing | null) => {
        showing = stage.hold = false;
        setHand(null);
        if (s !== run) return;
        // (once is enough until the child has come nearer; what was shown stays lit)
        stuck.did();
        stuck.passed(3);
        kept = what?.lit?.length ? what.lit : null;
        light(kept);
      };
      void Promise.resolve(F.show(s, box, stage.layout)).then((what) => {
        if (!what || !what.gestures.length || s !== run) { end(what); return; }
        setHand({ gestures: what.gestures, done: () => end(what) });
      }, () => end(null));
    };
    act.current = { hide, show };
    stage.show = show;
    stage.stepped = (s, ms) => {
      const begins = s !== run;
      if (begins) fresh(s);
      if (F.film && levelId && now.current.tries > 0) {
        filming.step(s, ms, begins);
        if (!filmed && (s as { status?: string }).status === 'lost') { filmed = true; filming.lost(F.film as FilmOf<unknown>); }
      }
      if (waits(s)) stuck.wait(ms);
      since += ms;
      if (since >= LOOK_MS || (s as { status?: string }).status !== 'playing') { since = 0; look(s); }
    };
    stage.heard = (events, s) => { if (s !== run) fresh(s); F.hear?.(events, s, feed); look(s); };
    return () => {
      stage.stepped = stage.heard = stage.show = null;
      stage.step = 0;
      stage.hold = false;
      noteTip(null);
      filming.end();
    };
  }, [F, classroom, gameId, levelId, much]);

  // the line is read out where the device has a voice and the sound is on
  const line = tip ?? (offer ? w.offer : null);
  const { can, say } = useSpeech(locale, line !== null);
  useEffect(() => { if (can && line) say(line, true); }, [can, say, line]);

  // „?” on a keyboard and Y on a gamepad ask for it too, while it is offered
  useEffect(() => {
    if (!offer) return undefined;
    const key = (e: KeyboardEvent) => { if (e.key === '?' && !e.repeat) { e.preventDefault(); act.current.show(); } };
    window.addEventListener('keydown', key);
    const pad = window.setInterval(() => { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected && g.buttons[3]?.pressed) act.current.show(); }, 80);
    return () => { window.removeEventListener('keydown', key); window.clearInterval(pad); };
  }, [offer]);

  return (
    <>
      <p className="sr-only" role="status">{line}</p>
      <AnimatePresence>{line && <Bubble key="tip" line={line} offer={offer} still={still} words={w} onShow={() => act.current.show()} onHide={() => act.current.hide()} />}</AnimatePresence>
      {lit && !hand && <Lights at={lit} still={still} />}
      {hand && <Shows {...hand} still={still} />}
    </>
  );
}

/** A box over a part of the game's screen, kept on it as the screen changes. */
function usePlace(find: () => CSSProperties | null): CSSProperties | null {
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const latest = useRef(find);
  useLayoutEffect(() => {
    const put = () => setPlace((was) => { const next = latest.current(); return JSON.stringify(was) === JSON.stringify(next) ? was : next; });
    put();
    window.addEventListener('resize', put);
    const late = window.setInterval(put, 400);
    return () => { window.removeEventListener('resize', put); window.clearInterval(late); };
  }, []);
  return place;
}

/**
 * Where the friend's line stands: in the band under the bar, which every game leaves free, never over the board. On a phone on
 * its side there is no such band: it takes the bar's own middle, between the key that leaves and the sound's, for as long as it is there.
 */
function bandPlace(): CSSProperties | null {
  const bar = document.querySelector('[data-hud]');
  const band = document.querySelector('[data-band]');
  if (!bar) return null;
  const { left, right, top, bottom } = bar.getBoundingClientRect();
  if (window.innerHeight <= 520 && window.innerWidth > window.innerHeight) {
    const from = bar.querySelector('button')?.getBoundingClientRect().right ?? left;
    const to = bar.querySelector('[data-sound-key]')?.getBoundingClientRect().left ?? right;
    return { left: from + 6, top, width: Math.max(180, to - from - 12), minHeight: Math.min(56, bottom - top) };
  }
  const b = band?.getBoundingClientRect();
  return b?.height ? { left: b.left, top: b.top, width: b.width, minHeight: b.height } : { left, top: bottom, width: right - left, minHeight: 56 };
}

function Bubble({ line, offer, still, words: w, onShow, onHide }: { line: string; offer: boolean; still: boolean; words: (typeof FRIEND_WORDS)['ro']; onShow(): void; onHide(): void }) {
  const place = usePlace(bandPlace);
  if (!place) return null;
  return (
    <motion.div data-friend="" initial={still ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={still ? { duration: 0.12 } : { type: 'spring', stiffness: 420, damping: 28 }}
      style={place} className={cn('@container pointer-events-none fixed z-20 flex items-center justify-center px-1', UNDER_CARDS)}>
      {/* (what the line has room for is measured in letters: with letters twice as large the keys stay as they are, and Țup and the key's word give it their place) */}
      <div className="pointer-events-auto flex max-w-full items-center gap-[8px] rounded-[18px] border-2 border-blue-300 bg-card py-0.5 pl-[8px] text-heading shadow-[0_3px_0_var(--card-edge)] dark:border-blue-700">
        <span aria-hidden className="-my-1 shrink-0 @max-[20rem]:hidden slim:hidden"><Character who="tup" pose={offer ? 'point' : 'talk'} size={44} motion={!still} /></span>
        <p aria-hidden className="min-w-0 flex-1 text-left text-small leading-tight font-extrabold text-balance [overflow-wrap:anywhere] @max-[25rem]:text-caption @max-[25rem]:leading-tight short:text-caption short:leading-tight">{whole(line)}</p>
        {offer && (
          <Button size="sm" data-show-me="" onClick={onShow} aria-label={w.show}
            className="h-auto min-h-[44px] min-w-[48px] shrink-0 gap-1.5 px-[10px] text-small leading-tight whitespace-normal">
            <Hand className="size-[28px]" /><span className="@max-[25rem]:sr-only slim:sr-only">{w.show}</span>
          </Button>
        )}
        <Button size="icon" variant="ghost" data-hide-tip="" aria-label={w.hide} onClick={onHide} className="size-[44px] min-h-[44px]! shrink-0 text-muted-foreground"><X aria-hidden /></Button>
      </div>
    </motion.div>
  );
}

function boxPlace(): CSSProperties | null {
  const r = boardBox()?.getBoundingClientRect();
  return r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
}

/** The ring round a thing; round a wide key a frame, so that it does not cut through its words. */
function round({ x, y, r = 24, w, h }: Point): CSSProperties {
  if (w && h) return { left: x - w / 2 - 4, top: y - h / 2 - 4, width: w + 8, height: h + 8, borderRadius: 20 };
  const R = Math.max(18, r + 6);
  return { left: x - R, top: y - R, width: 2 * R, height: 2 * R, borderRadius: '50%' };
}

/** A soft light round what helps, over the board and under every finger; it breathes, and with motion off it only stands there. */
function Lights({ at, still }: { at: readonly Point[]; still: boolean }) {
  const place = usePlace(boxPlace);
  return place && (
    <div aria-hidden data-lights="" style={place} className={cn('pointer-events-none fixed z-10 overflow-hidden', UNDER_CARDS)}>
      {at.map((p, i) => <span key={i} style={round(p)} className={cn('absolute border-4 border-gold-500 bg-gold-500/15 shadow-[0_0_0_3px_rgb(255_255_255/0.85),0_0_18px_6px_color-mix(in_oklab,var(--color-gold-500),transparent_45%)]', !still && 'animate-breathe')} />)}
    </div>
  );
}

/** The hand does it once in front of the child while the run waits; any press sends it away. */
function Shows({ gestures, done, still }: { gestures: readonly Gesture[]; done(): void; still: boolean }) {
  const place = usePlace(boxPlace);
  const ref = useRef<HTMLDivElement>(null);
  const ended = useRef(false);
  const [i, setI] = useState(0);
  const end = useCallback(() => { if (!ended.current) { ended.current = true; done(); } }, [done]);
  const ready = place !== null;
  useEffect(() => {
    if (!ready) return undefined;
    const g = gestures[i];
    const el = ref.current;
    if (!g) { end(); return undefined; }
    const drag = g.do === 'drag' && !!g.to;
    const long = COME_MS + PRESS_MS * (g.do === 'hold' ? 2.4 : 1) + (drag ? DRAG_MS : 0) + GO_MS + (still ? 700 : 0);
    const a = `translate(${g.from.x}px, ${g.from.y}px)`;
    const z = drag ? `translate(${g.to!.x}px, ${g.to!.y}px)` : a;
    const t = (ms: number) => Math.min(1, ms / long);
    if (el && still) el.style.transform = a;
    else el?.animate?.([
      { transform: `translate(${g.from.x + 14}px, ${g.from.y + 20}px)`, opacity: 0, offset: 0 },
      { transform: a, opacity: 1, offset: t(COME_MS) },
      { transform: `${a} scale(0.86)`, opacity: 1, offset: t(COME_MS + 140) },
      { transform: `${a} scale(0.86)`, opacity: 1, offset: t(long - GO_MS - (drag ? DRAG_MS : 120)), easing: 'ease-in-out' },
      { transform: drag ? `${z} scale(0.86)` : a, opacity: 1, offset: t(long - GO_MS) },
      { transform: z, opacity: 0, offset: 1 },
    ], { duration: long, fill: 'both' });
    const timer = window.setTimeout(() => setI(i + 1), long);
    return () => window.clearTimeout(timer);
  }, [gestures, i, still, ready, end]);
  useEffect(() => {
    // (the press that sends it away does nothing else)
    const key = (e: KeyboardEvent) => { if (e.key === 'Tab' || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation(); end(); };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [end]);
  const g = gestures[i];
  return (
    <div data-shows="" aria-hidden className="fixed inset-0 z-20 touch-none" onPointerDown={(e) => { e.preventDefault(); end(); }}>
      {place && (
        <div style={place} className="pointer-events-none absolute">
          {g && [g.from, ...(g.to ? [g.to] : [])].map((p, k) => {
            return <span key={`${i}-${k}`} style={round(p)} className={cn('absolute border-4 border-gold-500 bg-gold-500/15 shadow-[0_0_0_3px_rgb(255_255_255/0.85)]', k > 0 && 'border-dashed')} />;
          })}
          <div ref={ref} key={i} className="absolute top-0 left-0">
            <Hand className="absolute -top-1 -left-[21px] size-14 max-w-none drop-shadow-md" />
          </div>
        </div>
      )}
    </div>
  );
}
