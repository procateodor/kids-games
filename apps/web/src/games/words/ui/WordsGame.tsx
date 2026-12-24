import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Leaf, Lightbulb, ShoppingBag, Shuffle } from 'lucide-react';
import { Button, TargetIcon, cn } from '@poiana/ui';
import { Fingers } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { DEFAULT_DIFFICULTY, type GameProps, type Locale } from '../../kit/types';
import { useVoice } from '../../kit/voice';
import { CLUES } from '../clues';
import { configForEndless, configFromLevel } from '../engine/config';
import { STEP_MS, ask, back, clear, createGame, reshape, shuffle, spelt, submit, tap, tick, type } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { Lexicon } from '../engine/lexicon';
import { goalProgress, outcomeOf } from '../engine/scoring';
import type { GameEvent, GameState } from '../engine/types';
import { readPalette } from '../render/palette';
import { placeOf } from '../render/places';
import { WordsRenderer } from '../render/renderer';
import { STRINGS, type WordsStrings } from '../strings';
import { fetchWords, wordsHere } from '../words';
import { Hand } from './hand';
import { WordsSound } from './sound';

export type WordsGameProps = GameProps;

/** The kit's key over the board (`PAD_KEY`, a test holds them equal), written here so that its four arrows are not fetched with it. */
export const KEY = 'size-[64px] rounded-2xl after:absolute after:-inset-[4px] md:size-[72px] [&_svg]:size-[32px] [&_svg]:stroke-[3]';
const KEY_CAPS = [['A', '…', 'Z'], ['Enter'], ['←', '→', '↑', '↓'], ['Space']] as const;
const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

const upper = (t: string): string => t.toLocaleUpperCase('ro');
/** Letters one by one, as a voice should say them. */
const spaced = (t: string): string => [...upper(t)].join(', ');
const seen = (s: GameState, i: number): string => s.slots[i]!.cells.map((c) => (s.cells[c]!.open || s.cells[c]!.told ? upper(s.cells[c]!.ch) : '_')).join(' ');
/** The letters as they are met: round the clearing, or down the crate a row at a time. */
const inOrder = (s: GameState) => s.stones.slice().sort((a, b) => (s.cfg.crate ? Math.round(a.y) - Math.round(b.y) || a.x - b.x : a.seat - b.seat));

function readHud(s: GameState, t: WordsStrings): StandardHudState {
  const g = goalProgress(s);
  return { ...EMPTY_STANDARD_HUD, score: s.score, goal: g && { ...g, label: t.goalShort }, lives: s.cfg.crate ? s.sack : Math.max(0, s.leaves) };
}
function describe(s: GameState, t: WordsStrings, clues: Record<string, string>, paused: boolean): string {
  const letters = inOrder(s).map((a) => upper(a.ch)).join(', ');
  if (s.cfg.crate) return t.crateLabel({ letters, sack: s.sack, score: s.score, paused });
  const words = s.slots.map((q, i) => (q.got ? '' : t.slot(seen(s, i), clues[q.word] ?? '', i + 1))).filter(Boolean).join(' ');
  const g = goalProgress(s)!;
  return t.boardLabel({ letters, words, done: g.value, of: g.max, leaves: Math.max(0, s.leaves), score: s.score, paused });
}

/** The words of the child's language come first, in a file of their own; without them (no net) only the boards' words are known. */
export function WordsGame(props: WordsGameProps) {
  const { locale, className } = props;
  const [book, setBook] = useState<{ locale: Locale; lex: Lexicon } | null>(() => { const lex = wordsHere(locale); return lex && { locale, lex }; });
  useEffect(() => {
    let on = true;
    void fetchWords(locale).then((lex) => { if (on) setBook({ locale, lex }); });
    return () => { on = false; };
  }, [locale]);
  if (!book || book.locale !== locale) return <div data-game="cuvintel" aria-busy className={cn('h-full w-full bg-background', className)} />;
  return <Table key={locale} {...props} lex={book.lex} />;
}

/** Words from letters: the kit's session (kit/session.ts) run on this game's engine, picture, words, sounds and hand (hand.ts). */
function Table({ lex, ...props }: WordsGameProps & { lex: Lexicon }) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const clues = CLUES[locale];
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;
  const host = placeOf(level?.id ?? 'endless').who[0]!;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new WordsSound(lvl));
  const voice = useVoice('', false, locale);
  const still = useStill();
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new WordsRenderer(cv, pal), readPalette);
  const hand = useRef(new Hand());
  const fingers = useRef(new Fingers());
  // the autopilot of the dev tools is fetched when it is asked for
  const bot = useRef<((s: GameState) => void) | null>(null);
  const { autopilot } = props;
  useEffect(() => { if (autopilot) void import('../engine/bot').then(({ botMove, newMind }) => { const mind = newMind(); bot.current = (s) => botMove(s, mind); }); }, [autopilot]);
  // where the first key stands: by the clearing, which on a screen held sideways is its right half
  const [keyLeft, setKeyLeft] = useState(8);
  // what the letters are, for the buttons a screen reader finds
  const [letters, setLetters] = useState<{ id: number; ch: string; on: boolean; gold: boolean }[]>([]);
  const lettersNow = useRef('');

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    create: (seed) => createGame(level ? configFromLevel(level, locale, seed) : configForEndless(difficulty, locale, seed), lex),
    stepMs: STEP_MS,
    tick: (s) => {
      s.swift = still;
      const c = renderer.current?.layout.crate;
      if (c && s.cfg.crate) reshape(s, c.w);
      return tick(s);
    },
    bot: (s) => bot.current?.(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => describe(s, t, clues, paused),
    onRun: (s) => { hand.current.drop(null, renderer.current); fingers.current.clear(); renderer.current?.reset(s); lettersNow.current = ''; },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      let hit = 0;
      for (const e of events) {
        switch (e.type) {
          case 'pick': sound.letter(e.n); io.say(spaced(spelt(s, s.path)), true); break;
          case 'back': sound.back(e.n); break;
          case 'far': sound.far(); break;
          case 'found':
            sound.found(e.word.length);
            voice.say(e.word);
            if (e.slot < 0) {
              sound.whole(e.word.length * 0.083 + 0.24);
              io.say(t.say.crate(upper(e.word), e.points, s.sack), true);
              if (e.word.length > 4) { io.shout(t.super, 'super'); io.cheer(); }
            }
            break;
          case 'land': sound.land(e.n); break;
          case 'whole': sound.whole(); io.cheer(); io.say(e.free ? t.say.free(upper(e.word)) : t.say.found(upper(e.word), s.slots.filter((q) => !q.got).length), true); break;
          case 'jar': sound.jar(); voice.say(e.word); io.shout(t.jar(upper(e.word)), 'super'); io.say(t.say.jar(upper(e.word)), true); io.cheer(); break;
          case 'again': sound.again(); io.say(t.say.again(upper(e.word)), true); break;
          case 'no': sound.no(); io.say(t.say.no(spaced(spelt(s, e.ids)), s.cfg.crate ? null : Math.max(0, s.leaves)), true); break;
          case 'pop': sound.pop(e.n); break;
          case 'hit': hit = Math.max(hit, e.force); break;
          case 'shuffle': sound.shuffle(); if (!s.cfg.crate) io.say(t.say.shuffled(inOrder(s).map((a) => upper(a.ch)).join(', ')), true); break;
          case 'point': sound.point(); io.say(`${e.slot >= 0 ? `${clues[s.slots[e.slot]!.word] ?? ''} ` : ''}${t.say.hint(spaced(spelt(s, e.ids)))}`, true); break;
          case 'last': sound.last(); io.shout(t.lastLetters, 'gold'); io.say(t.lastLetters); break;
          case 'won': sound.win(); break;
          case 'lost': if (!s.cfg.crate) sound.lose(); else sound.win(); break;
          default: break;
        }
      }
      if (hit > 2.6) sound.hit(hit, now);
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => {
      const r = renderer.current;
      if (r) { r.draw(s, alpha, now); if (r.layout.keyLeft !== keyLeft) setKeyLeft(r.layout.keyLeft); }
      const list = inOrder(s); const is = list.map((a) => `${a.id}${a.ch}${s.path.includes(a.id) ? '!' : ''}`).join();
      if (is !== lettersNow.current && (!s.cfg.crate || s.lying || s.path.length)) { lettersNow.current = is; setLetters(list.map((a) => ({ id: a.id, ch: a.ch, on: s.path.includes(a.id), gold: a.gold }))); }
    },
    onKeyDown: (e, s, phase) => {
      const r = renderer.current;
      const free = !onButton(e);
      if (e.key in ARROWS) { const [dx, dy] = ARROWS[e.key]!; if (r) r.cursor = r.beside(s, r.cursor, dx, dy); return true; }
      if (e.key === 'Backspace') { back(s); return true; }
      if (e.key === 'Enter' && free) { if (!e.repeat && phase === 'playing') { if (s.path.length > 1) submit(s); else if (r?.cursor != null) tap(s, r.cursor); } return true; }
      if (e.key === ' ' && free) { if (!e.repeat && r) { if (r.cursor === null) r.cursor = r.beside(s, null, 1, 0); else tap(s, r.cursor); } return true; }
      if (e.key.length === 1 && /\p{L}/u.test(e.key)) {
        if (e.repeat) return true;
        const ch = e.key.toLocaleLowerCase('ro').replace('ş', 'ș').replace('ţ', 'ț');
        if (type(s, ch)) { if (r) r.cursor = null; } else { sound.far(); game.say(t.say.noLetter(upper(ch)), true); }
        return true;
      }
      return false;
    },
    onPad: (button, s) => {
      const r = renderer.current;
      if (!r) return;
      if (button in ARROWS) { const [dx, dy] = ARROWS[button]!; r.cursor = r.beside(s, r.cursor, dx, dy); } else if (button === 'a') { if (r.cursor === null) r.cursor = r.beside(s, null, 1, 0); else tap(s, r.cursor); } else if (button === 'b') back(s);
    },
    spaceActs: true,
    unhurried: true,
  });

  const { phase, hud, outcome } = game;
  const open = phase === 'playing' || phase === 'countdown';
  useEffect(() => { if (!open) { hand.current.drop(game.state(), renderer.current); fingers.current.clear(); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    capture(e);
    if (!fingers.current.press(e)) return;
    const s = game.state(); const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    sound.unlock();
    const { x, y } = boardPoint(e);
    if (hand.current.press(s, r, x, y)) return;
    const slot = r.pictureAt(s, x, y);
    if (slot !== null) { ask(s, slot); return; }
    clear(s);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!fingers.current.move(e)) return;
    const s = game.state(); const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    const box = e.currentTarget.getBoundingClientRect();
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const q of all) hand.current.move(s, r, q.clientX - box.left, q.clientY - box.top);
    const { x, y } = boardPoint(e);
    hand.current.move(s, r, x, y);
  };
  const letGo = (e: PointerEvent<HTMLDivElement>) => {
    if (!fingers.current.lift(e)) return;
    const s = game.state(); const r = renderer.current;
    if (!s || !r) return;
    if (e.type === 'pointerup' && game.armed()) hand.current.lift(s, r); else hand.current.drop(s, r);
  };
  const act = (f: (s: GameState) => void) => () => { const s = game.state(); if (s && game.armed()) { sound.unlock(); f(s); } };

  const starRules = level && [t.starFinish, t.starMisses(level.misses), t.starMore(level.more)];
  return (
    <GameStage gameId="cuvintel" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp: letGo, onPointerCancel: letGo }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: host }}
          lives={level ? { icon: <Leaf aria-hidden />, label: t.leaves } : { icon: <ShoppingBag aria-hidden />, label: t.sack }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {open && (
        <>
          {/* the two keys in the lower corners: the letters mixed, a friend asked */}
          <Button type="button" variant="neutral" size="icon-lg" data-mix="" aria-label={level ? t.shuffle : t.shake} style={{ left: keyLeft }} className={cn(KEY, 'absolute bottom-[max(10px,env(safe-area-inset-bottom))] touch-manipulation')} onClick={act(shuffle)}>
            <Shuffle aria-hidden />
          </Button>
          <Button type="button" variant="neutral" size="icon-lg" data-ask="" aria-label={t.help} className={cn(KEY, 'absolute right-[max(8px,env(safe-area-inset-right))] bottom-[max(10px,env(safe-area-inset-bottom))] touch-manipulation')} onClick={act((s) => ask(s))}>
            <Lightbulb aria-hidden />
          </Button>
          {/* the letters as buttons, for a screen reader: not in the way of the Tab key, which has the arrows and the letters themselves */}
          <div role="group" aria-label={t.letters} className="sr-only">
            {letters.map((a) => <button key={a.id} type="button" tabIndex={-1} aria-pressed={a.on} onClick={act((s) => { if (s.path[s.path.length - 1] !== a.id) tap(s, a.id); })}>{t.letter(upper(a.ch), a.on, a.gold)}</button>)}
            <button type="button" tabIndex={-1} onClick={act(submit)}>{t.done}</button>
            <button type="button" tabIndex={-1} onClick={act(back)}>{t.takeBack}</button>
          </div>
        </>
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level} aloud
          goals={level ? [{ icon: <TargetIcon />, text: t.goal(level.board[locale].put.length) }, { icon: <Leaf aria-hidden />, text: t.leavesGoal(level.leaves) }] : undefined} who={host}
          stars={starRules} about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }} onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who={host}
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: level ? t.lost.title : t.over, hint: t.lost.hint, icon: <Leaf aria-hidden /> }}
          extra={{ label: t.longest, value: outcome.maxLength ?? 0, tone: 'gold' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}
