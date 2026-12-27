import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Leaf, Lightbulb, ShoppingBag, Shuffle, Volume2 } from 'lucide-react';
import { Button, TargetIcon, cn } from '@poiana/ui';
import { Fingers, wobbled } from '../../kit/fingers';
import { GameStage } from '../../kit/GameStage';
import { ARROWS, SPACE, Callout, Countdown, PauseMenu } from '../../kit/Overlays';
import { LookPicker, StandardHud, StandardIntro, StandardResult, EMPTY_STANDARD_HUD, sameStandardHud, settledStandardHud, useLook, type StandardHudState } from '../../kit/panels';
import { useGameSound } from '../../kit/run';
import { boardPoint, capture, onBoard, onButton, useGameSession, useRenderer, useStill } from '../../kit/session';
import { Sign } from '../../kit/signs';
import { stage } from '../../kit/stage';
import { DEFAULT_DIFFICULTY, type GameProps } from '../../kit/types';
import { useVoice } from '../../kit/voice';
import { configForEndless, configFromLevel } from '../engine/config';
import { STEP_MS, ask, peek, back, clear, createGame, reshape, roundOf, shuffle, spelt, submit, tap, tick, turnOf, type } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { goalProgress, outcomeOf } from '../engine/scoring';
import { JOKER, type GameEvent, type GameState } from '../engine/types';
import { LOOKS, materialOf, type LookId } from '../looks';
import { readPalette } from '../render/palette';
import { fetchPictures, pictureOf } from '../render/pictures';
import { placeOf } from '../render/places';
import { STRINGS, type Idea, type WordsStrings } from '../strings';
import { SWATCH } from '../Swatch';
import type { Book } from '../words';
import { Hand } from './hand';
import { fetchTable, tableHere, type Laid } from './table';
import { WordsSound } from './sound';

export type WordsGameProps = GameProps;

/** The kit's key over the board (`PAD_KEY`, a test holds them equal), written here so that its four arrows are not fetched with it. */
export const KEY = 'touch-none size-[64px] rounded-2xl after:absolute after:-inset-[4px] md:size-[72px] [&_svg]:size-[32px] [&_svg]:stroke-[3]';
const KEY_CAPS = [['A', '…', 'Z'], ['Enter'], ARROWS, [SPACE]] as const;
const STEPS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** How long a word's pebbles are on their way to the jar (seconds), as they are drawn. */
const THROWN_S = 0.5;
const upper = (t: string): string => t.toLocaleUpperCase('ro');
/** Letters one by one, as a voice should say them; a ladybird among them by her name. */
const named = (ch: string, t: WordsStrings): string => (ch === JOKER ? t.joker.name : upper(ch));
const spaced = (word: string, t: WordsStrings): string => [...word].map((ch) => named(ch, t)).join(', ');
const seen = (s: GameState, i: number): string => s.slots[i]!.cells.map((c) => (s.cells[c]!.open || s.cells[c]!.told ? upper(s.cells[c]!.ch) : '_')).join(' ');
/** The letters as they are met: round the clearing, or down the crate a row at a time. */
const inOrder = (s: GameState) => s.stones.slice().sort((a, b) => (s.crate ? Math.round(a.y) - Math.round(b.y) || a.x - b.x : a.seat - b.seat));

function readHud(s: GameState, t: WordsStrings): StandardHudState {
  const g = goalProgress(s);
  return { ...EMPTY_STANDARD_HUD, score: s.score, goal: g && { ...g, label: t.goalShort }, lives: s.cfg.crate ? s.sack : Math.max(0, s.leaves) };
}
/** A round without pictures says in a line over the table what it asks. `chars`: the room it needs at most, so that the board under it stays where it is; `say`: what a voice reads. */
interface NoteText { text: string; word?: string; more?: string; say: string; chars: number }
function noteOf(s: GameState, t: WordsStrings, { clues }: Book): NoteText | null {
  const r = roundOf(s);
  if (!r) return null;
  if (r.kind === 'crate') { const text = t.note.aim[r.aim!]; return { text, more: t.inSack(s.sack), say: text, chars: text.length + 12 }; }
  if (r.kind === 'say') return { text: r.text!, word: s.slots[0]!.got ? s.slots[0]!.word : undefined, say: r.text!.replace('____', '…'), chars: r.text!.length + s.slots[0]!.word.length };
  if (r.kind === 'ladder') {
    const at = turnOf(s); const line = clues[s.slots[at < 0 ? s.slots.length - 1 : at]!.word] ?? '';
    return { text: line, say: line, chars: Math.max(...s.slots.slice(1).map((q) => clues[q.word]?.length ?? 0)) };
  }
  const text = r.family ? t.note.family[r.family] ?? '' : r.kind === 'mirror' ? t.note.mirror : r.kind === 'free' ? t.note.free(r.need) : '';
  return text ? { text, say: text, chars: text.length } : null;
}
const said = (t: string): string => t.replace(/____/g, '…');

function describe(s: GameState, t: WordsStrings, { clues }: Book, paused: boolean): string {
  const letters = inOrder(s).map((a) => named(a.ch, t)).join(', ');
  const r = roundOf(s); const g = goalProgress(s); const leaves = Math.max(0, s.leaves);
  if (s.crate) return `${t.crateLabel({ letters, sack: s.sack, score: s.score, paused })}${s.wish ? ` ${t.wish.about(clues[s.wish] ?? '')}` : ''}${r?.aim && g ? ` ${t.note.aim[r.aim]} ${t.say.aim(g.value, g.max)}` : ''}`;
  const left = s.slots.map((q, i) => ({ q, i })).filter(({ q }) => !q.got);
  const words = (() => {
    const at = turnOf(s);
    switch (r?.kind) {
      case 'free': return t.asks.list(s.list.map((q) => upper(q.word)).join(', '), r.need);
      case 'say': return said(r.text!);
      case 'mirror': return left.map(({ i }) => t.asks.mirror(upper(s.slots[i - 1]!.word))).join(' ');
      case 'ladder': return at > 0 ? t.asks.ladder(upper(s.slots[at - 1]!.word), clues[s.slots[at]!.word] ?? '') : '';
      case 'gap': return at < 0 ? '' : t.slot(seen(s, at), clues[s.slots[at]!.word] ?? '', at + 1);
      default: return `${r?.family ? `${t.asks.family(t.note.family[r.family] ?? '')} ` : ''}${left.map(({ q, i }) => t.slot(seen(s, i), r?.family ? '' : clues[q.word] ?? '', i + 1)).join(' ')}`;
    }
  })();
  return t.boardLabel({ letters, words: words.trim(), done: g!.value, of: g!.max, leaves, score: s.score, paused });
}

/** How much larger than usual the reader has set the text. */
const textScale = (): number => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;

/** The words of the child's language and what draws them come first, in files of their own. */
export function WordsGame(props: WordsGameProps) {
  const { locale, className } = props;
  const [laid, setLaid] = useState<Laid | null>(() => tableHere(locale));
  // (no net: the route's error page says so and offers a way on; an empty table would stand here for ever)
  const [failed, setFailed] = useState<{ why: unknown } | null>(null);
  useEffect(() => {
    let on = true;
    void fetchTable(locale).then((it) => { if (on) setLaid(it); }, (why: unknown) => { if (on) setFailed({ why }); });
    return () => { on = false; };
  }, [locale]);
  if (failed) throw failed.why;
  if (!laid || laid.locale !== locale) return <div data-game="cuvintel" aria-busy className={cn('h-full w-full bg-background', className)} />;
  return <Table key={locale} {...props} book={laid.book} Drawing={laid.Drawing} />;
}

/** What is written over the table now, and where. */
interface NoteView { text: string; word?: string; more?: string; say: string; x: number; y: number; w: number; h: number; size: number }

/** Words from letters: the kit's session (kit/session.ts) run on this game's engine, picture, words, sounds and hand (hand.ts). */
function Table({ book, Drawing, ...props }: WordsGameProps & { book: Book; Drawing: Laid['Drawing'] }) {
  const { mode, levelId, difficulty = DEFAULT_DIFFICULTY, bestScore = 0, hearts, locale, onExit, onNext, className } = props;
  const t = STRINGS[locale];
  const { clues } = book;
  const level = mode === 'adventure' ? levelById(levelId ?? '') ?? LEVELS[0]! : undefined;
  const title = level ? level.title[locale] : `${t.modes.endless} · ${t.difficulty[difficulty].name}`;
  const host = placeOf(level?.id ?? 'endless').who[0]!;

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { sound, muted, toggleSound } = useGameSound((lvl) => new WordsSound(lvl));
  const [note, setNote] = useState<NoteView | null>(null);
  const noteNow = useRef('');
  const scale = useRef(1);
  const [reading, setReading] = useState(false);
  // (a sentence, a riddle, what the crate asks for: read out when it comes, by the device's own voice, over any word still being said)
  const voice = useVoice(note?.say ?? '', reading && !!note, locale, reading);
  const still = useStill();
  const looks = useLook('cuvintel', LOOKS);
  const look = materialOf(looks.look as LookId);
  const renderer = useRenderer(wrap, canvas, still, (cv, pal) => new Drawing(cv, pal), readPalette, (r) => r.setLook(look));
  useEffect(() => { renderer.current?.setLook(look); }, [renderer, look]);
  // the pictures of the units so far, in files of their own
  const unit = level?.unit ?? 0;
  useEffect(() => { void fetchPictures(locale, unit || 8); }, [locale, unit]);
  // what a touched picture says of itself, over the letters for a while: the device's voice reads it too, where it is on
  const [told, setTold] = useState<Pick<NoteView, 'text' | 'more' | 'x' | 'y' | 'w' | 'size'> & { /** How far over (x, y) it ends: letters held stand there, and are still read. */ up?: number } | null>(null);
  const toldNow = useRef(0);
  const hush = () => { if (toldNow.current) { toldNow.current = 0; setTold(null); } };
  const hand = useRef(new Hand());
  const fingers = useRef(new Fingers());
  /** The finger that the hand follows. */
  const drawing = useRef(-1);
  /** The other thumb, down while the first rests on its letter. */
  const beside = useRef<{ id: number; x: number; y: number; at: number } | null>(null);
  // the autopilot of the dev tools is fetched when it is asked for
  const bot = useRef<((s: GameState) => void) | null>(null);
  const { autopilot } = props;
  useEffect(() => { if (autopilot) void import('../engine/bot').then(({ botMove, newMind }) => { const mind = newMind(); bot.current = (s) => botMove(s, mind); }); }, [autopilot]);
  // where the first key stands: by the clearing, which on a screen held sideways is its right half
  const [keyLeft, setKeyLeft] = useState(8); const [keyRight, setKeyRight] = useState(8); const [gift, setGift] = useState(false);
  // what the letters are, for the buttons a screen reader finds
  const [letters, setLetters] = useState<{ id: number; ch: string; on: boolean; gold: boolean }[]>([]);
  const lettersNow = useRef('');

  const game = useGameSession<GameState, GameEvent, StandardHudState>({
    props, t, sound,
    feasted: true, // (the last picture has jumped, the friend has danced)
    create: (seed) => createGame(level ? configFromLevel(level, locale, book.rounds.get(level.id)!, seed, book.animals, props.help) : configForEndless(difficulty, locale, seed, { has: (w) => w in clues && pictureOf(w, locale) === w }), book.lex),
    stepMs: STEP_MS,
    tick: (s) => {
      s.swift = still;
      const c = renderer.current?.layout.crate;
      if (c && s.crate) reshape(s, c.w);
      return tick(s);
    },
    bot: (s) => bot.current?.(s),
    outcome: outcomeOf,
    emptyHud: EMPTY_STANDARD_HUD,
    readHud: (s) => readHud(s, t),
    sameHud: sameStandardHud,
    settleHud: settledStandardHud,
    describe: (s, paused) => describe(s, t, book, paused),
    onRun: (s) => { hush(); hand.current.drop(null, renderer.current); fingers.current.clear(); renderer.current?.reset(s); lettersNow.current = ''; noteNow.current = ''; scale.current = textScale(); },
    onEvents: (events, s, now, io) => {
      renderer.current?.onEvents(events, s, now);
      let hit = 0;
      if (events.some((e) => e.type === 'pick' || e.type === 'round' || e.type === 'shuffle' || e.type === 'won')) hush();
      for (const e of events) {
        switch (e.type) {
          case 'pick': sound.letter(e.n); io.say(spaced(spelt(s, s.path), t), true); break;
          case 'back': sound.back(e.n); break;
          case 'far': sound.far(); break;
          case 'found':
            sound.found(e.word.length);
            voice.say(e.word);
            if (e.slot < 0) {
              sound.whole(e.word.length * 0.083 + 0.24);
              io.say(`${t.say.crate(upper(e.word), e.points, s.sack)}${events.some((q) => q.type === 'golden') ? ` ${t.say.golden}` : ''}`, true);
              if (roundOf(s)) { const g = goalProgress(s)!; io.say(`${upper(e.word)}! ${t.say.aim(g.value, g.max)}`, true); }
              if (e.word.length > 4) { io.shout(t.super, 'super'); io.cheer(); }
            }
            break;
          case 'land': sound.land(e.n); break;
          case 'whole': sound.whole(); io.cheer(); io.say(e.free ? t.say.free(upper(e.word)) : t.say.found(upper(e.word), s.slots.filter((q) => !q.got).length), true); break;
          case 'jar': sound.jar(e.word.length, still ? 0 : THROWN_S); voice.say(e.word); io.shout(t.jar(upper(e.word)), 'super'); io.say(t.say.jar(upper(e.word)), true); io.cheer(); break;
          case 'listed': { const g = goalProgress(s)!; sound.jar(e.word.length, still ? 0 : THROWN_S, true); if (e.gold) sound.whole(still ? 0.4 : 0.95); voice.say(e.word); io.say(t.say.listed(upper(e.word), g.value, g.max), true); io.cheer(); if (e.word.length > 4) io.shout(t.super, 'super'); break; }
          case 'nearer': sound.nearer(); break;
          case 'round': sound.round(); io.say(`${t.say.round(e.n + 1, s.cfg.rounds.length)} ${describe(s, t, book, false)}`, true); break;
          case 'feast': sound.feast(); io.cheer(); io.say(t.say.feast, true); break;
          case 'again': sound.again(); io.say(t.say.again(upper(e.word)), true); break;
          case 'no': sound.no(); io.say(t.say.no(spaced(spelt(s, e.ids), t), s.cfg.crate ? null : Math.max(0, s.leaves)), true); break;
          case 'golden': sound.golden(still ? 0.5 : e.n * 0.083 + 0.63); break;
          case 'pop': sound.pop(e.n); break;
          case 'hit': hit = Math.max(hit, e.force); break;
          case 'joker': sound.joker(); io.shout(t.joker.here, 'gold'); io.say(t.say.joker); break;
          case 'became': sound.became(); io.say(t.say.became(upper(e.ch))); break;
          case 'wish': if (e.word) { sound.wish(); io.shout(t.wish.here, 'gold'); io.say(`${t.wish.here} ${clues[e.word] ?? ''}`); } break;
          case 'granted': sound.granted(); io.shout(t.wish.found(e.letters), 'super'); io.say(t.wish.found(e.letters)); io.cheer(); break;
          case 'shuffle': sound.shuffle(); if (!s.crate) io.say(t.say.shuffled(inOrder(s).map((a) => upper(a.ch)).join(', ')), true); break;
          case 'tell': {
            const q = s.slots[e.slot]!; const r = roundOf(s)!; const at = renderer.current?.layout;
            const clue = q.got ? upper(q.word) : clues[q.word] ?? (r.family ? t.note.family[r.family] ?? '' : t.note.mirror);
            const first = e.first ? t.say.hint(upper(e.first)) : '';
            sound.point(); voice.say(q.got ? q.word : clue); io.say(`${clue} ${first}`, true);
            if (at) { toldNow.current = now + 2600 + clue.length * 55; setTold({ text: clue, more: first, x: at.word.x, y: at.word.y, up: s.path.length > 0 && at.word.y > at.word.size * 2 ? at.word.size * 0.75 + 6 : 0, w: Math.min(at.word.wide, 420), size: Math.max(16, Math.min(20, at.word.size * 0.52)) * Math.min(1.5, scale.current) }); }
            break;
          }
          case 'point': sound.point(); if (e.asked && e.slot >= 0 && s.slots[e.slot]!.card === 'picture') voice.say(clues[s.slots[e.slot]!.word] ?? ''); io.say(`${e.slot >= 0 ? `${clues[s.slots[e.slot]!.word] ?? ''} ` : ''}${t.say.hint(spaced(spelt(s, e.ids), t))}`, true); break;
          case 'last': sound.last(); io.shout(t.lastLetters, 'gold'); io.say(t.lastLetters); break;
          case 'won': sound.win(); break;
          case 'lost': if (!s.cfg.crate) sound.lose(); else sound.crate(); break;
          default: break;
        }
      }
      if (hit > 2.6) sound.hit(hit, now);
    },
    onRecord: (now) => renderer.current?.record(now),
    draw: (s, alpha, now) => {
      // a friend offers it to a child who is stuck (D-275): the bulb is lit, and costs no star; the endless crate has none to cost
      if ((!!level && stage.step >= 3) !== gift) setGift(!gift);
      const r = renderer.current;
      if (r) {
        const n = noteOf(s, t, book);
        r.setNote(n && { chars: n.chars, scale: scale.current });
        r.draw(s, alpha, now);
        if (toldNow.current && now > toldNow.current) hush();
        if (r.layout.keyLeft !== keyLeft) setKeyLeft(r.layout.keyLeft);
        if (r.layout.keyRight !== keyRight) setKeyRight(r.layout.keyRight);
        const at = r.layout.note; const is = n && at && !r.covered ? `${n.text}|${n.word ?? ''}|${n.more ?? ''}|${at.x}|${at.y}|${at.w}|${at.h}` : '';
        if (is !== noteNow.current) { noteNow.current = is; setNote(n && at && is ? { text: n.text, word: n.word, more: n.more, say: n.say, ...at } : null); }
      }
      const list = inOrder(s); const is = list.map((a) => `${a.id}${a.ch}${s.path.includes(a.id) ? '!' : ''}`).join();
      if (is !== lettersNow.current && (!s.crate || s.lying || s.path.length)) { lettersNow.current = is; setLetters(list.map((a) => ({ id: a.id, ch: a.ch, on: s.path.includes(a.id), gold: a.gold }))); }
    },
    onKeyDown: (e, s, phase) => {
      const r = renderer.current;
      const free = !onButton(e);
      if (e.key in STEPS) { const [dx, dy] = STEPS[e.key]!; r?.step(s, dx, dy); return true; }
      if (e.key === 'Backspace') { back(s); return true; }
      if (e.key === 'Enter' && free) { if (!e.repeat && phase === 'playing') { if (s.path.length > 1) submit(s); else if (r && r.chosen !== null) tap(s, r.chosen); } return true; }
      if (e.key === ' ' && free) { if (!e.repeat && r) { if (r.chosen === null) r.step(s, 1, 0); else tap(s, r.chosen); } return true; }
      if (e.key.length === 1 && /\p{L}/u.test(e.key)) {
        if (e.repeat) return true;
        const ch = e.key.toLocaleLowerCase('ro').replace('ş', 'ș').replace('ţ', 'ț');
        if (type(s, ch)) { r?.hideCursor(); } else { sound.far(); game.say(t.say.noLetter(upper(ch)), true); }
        return true;
      }
      return false;
    },
    onPad: (button, s) => {
      const r = renderer.current;
      if (!r) return;
      if (button in STEPS) { const [dx, dy] = STEPS[button]!; r.step(s, dx, dy); } else if (button === 'a') { if (r.chosen === null) r.step(s, 1, 0); else tap(s, r.chosen); } else if (button === 'b') back(s);
    },
    spaceActs: true,
    unhurried: true,
  });

  const { phase, hud, outcome } = game;
  const open = phase === 'playing' || phase === 'countdown';
  useEffect(() => { setReading(phase === 'playing'); }, [phase]);
  useEffect(() => { if (!open) { hand.current.drop(game.state(), renderer.current); fingers.current.clear(); beside.current = null; } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onBoard(e, canvas)) return;
    capture(e);
    if (!fingers.current.press(e)) { beside.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp }; return; }
    drawing.current = e.pointerId;
    const s = game.state(); const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    sound.unlock();
    const { x, y } = boardPoint(e);
    if (hand.current.press(s, r, x, y)) return;
    // the picture that a friend holds up tells its riddle
    if (s.wish && !s.path.length && r.wishTouched(x, y)) {
      const clue = clues[s.wish] ?? ''; const now = performance.now(); const { word, crate } = r.layout;
      r.nod(now); sound.point(); voice.say(clue); game.say(clue, true); toldNow.current = now + 2600 + clue.length * 55;
      setTold({ text: clue, more: '', x: word.x, y: crate!.floor - crate!.rim * crate!.unit + 44, w: Math.min(r.layout.w - 40, 420), size: 18 * Math.min(1.7, textScale()) });
      return;
    }
    const slot = r.pictureAt(s, x, y);
    if (slot !== null) { peek(s, slot); return; }
    clear(s);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const f = fingers.current.move(e);
    if (!f) return;
    const s = game.state(); const r = renderer.current;
    if (!s || !r || !game.armed()) return;
    const box = e.currentTarget.getBoundingClientRect();
    // (the finger that had the letters only rested: this one draws from where it came down, not from that one's place)
    if (drawing.current !== e.pointerId) { drawing.current = e.pointerId; beside.current = null; hand.current.press(s, r, f.x - box.left, f.y - box.top); }
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const q of all) hand.current.move(s, r, q.clientX - box.left, q.clientY - box.top);
    const { x, y } = boardPoint(e);
    hand.current.move(s, r, x, y);
  };
  const letGo = (e: PointerEvent<HTMLDivElement>) => {
    // (two thumbs touch the letters in turn, one down before the other is up: both letters count)
    const had = fingers.current.lift(e);
    const two = beside.current?.id === e.pointerId ? beside.current : null;
    if (two) beside.current = null;
    const other = !!two && e.type === 'pointerup' && wobbled(two, e) && !hand.current.drawing;
    const s = game.state(); const r = renderer.current;
    if (!s || !r) return;
    if (other && game.armed()) { const { x, y } = boardPoint(e); hand.current.beside(s, r, x, y); }
    if (!had) return;
    if (e.type === 'pointerup' && game.armed()) hand.current.lift(s, r); else hand.current.drop(s, r);
  };
  const act = (f: (s: GameState) => void) => () => { const s = game.state(); if (s && game.armed()) { sound.unlock(); f(s); } };

  const starRules = level && [t.starFinish, t.starMore(level.more, level.asks), t.starMisses(level.misses)];
  const rounds = level ? book.rounds.get(level.id)!.length : 0;
  return (
    <GameStage gameId="cuvintel" bleed className={cn(className)} wrapRef={wrap} canvasRef={canvas} boardLabel={game.boardLabel} said={game.said}
      boardProps={{ onPointerDown, onPointerMove, onPointerUp: letGo, onPointerCancel: letGo }}
      hud={(
        <StandardHud t={t} hud={hud} title={title} hearts={hearts} best={bestScore} muted={muted} still={game.still} canPause={game.canPause}
          onPause={game.pause} onExit={game.exit} onToggleSound={toggleSound} pauseRef={game.pauseKey} buddy={{ cheers: game.cheers, won: game.won, who: host }}
          lives={level ? { icon: <Sign icon={Leaf} of="lives" />, label: t.leaves } : { icon: <Sign icon={ShoppingBag} of="moves" />, label: t.sack }}
          callout={game.callout && phase === 'playing' ? <Callout {...game.callout} /> : null} />
      )}>
      {open && (
        <>
          {note && <Note {...note} can={voice.can} again={t.note.again} onSay={() => voice.say(note.say)} />}
          {told && <p data-told="" aria-hidden className="pointer-events-none absolute w-max rounded-2xl border-2 border-border-strong bg-card px-3 py-1.5 text-center leading-[1.2] font-extrabold text-balance text-heading" style={{ left: told.x, top: told.y - (told.up ?? 0), translate: `-50% ${told.up ? '-100%' : '-50%'}`, maxWidth: told.w, fontSize: told.size }}>{told.text}{told.more && <span className="block text-success-text">{told.more}</span>}</p>}
          {/* the two keys in the lower corners: the letters mixed, a friend asked */}
          <Button type="button" variant="neutral" size="icon-lg" data-mix="" aria-label={level ? t.shuffle : t.shake} style={{ left: keyLeft }} className={cn(KEY, 'absolute bottom-[max(8px,env(safe-area-inset-bottom))] touch-manipulation')} onClick={act(shuffle)}>
            <Shuffle aria-hidden />
          </Button>
          <Button type="button" variant={gift ? 'primary' : 'neutral'} size="icon-lg" data-ask={gift ? 'gift' : ''} aria-label={gift ? t.gift : t.help} style={{ right: `max(${keyRight}px, env(safe-area-inset-right))` }} className={cn(KEY, 'absolute bottom-[max(8px,env(safe-area-inset-bottom))] touch-manipulation', gift && !game.still && 'animate-nod')} onClick={act((s) => { ask(s, s.eyed, gift); stage.show?.(); })}>
            <Lightbulb aria-hidden />
          </Button>
          {/* the letters as buttons, for a screen reader: not in the way of the Tab key, which has the arrows and the letters themselves */}
          <div role="group" aria-label={t.letters} className="sr-only">
            {letters.map((a) => <button key={a.id} type="button" tabIndex={-1} aria-pressed={a.on} onClick={act((s) => { if (s.path[s.path.length - 1] !== a.id) tap(s, a.id); })}>{t.letter(named(a.ch, t), a.on, a.gold)}</button>)}
            <button type="button" tabIndex={-1} onClick={act(submit)}>{t.done}</button>
            <button type="button" tabIndex={-1} onClick={act(back)}>{t.takeBack}</button>
          </div>
        </>
      )}
      {phase === 'countdown' && <Countdown n={game.count} t={t} still={game.still} />}
      {phase === 'intro' && (
        <StandardIntro t={t} locale={locale} title={title} level={level}
          goals={level ? [{ icon: <TargetIcon />, text: `${t.goals[level.idea as Idea]}${rounds > 1 ? ` ${t.rounds(rounds)}` : ''}` }, { icon: <Sign icon={Leaf} of="lives" />, text: t.leavesGoal(level.leaves + (props.help ?? 0), level.grow === 'board' && rounds < 2 ? null : level.grow) }] : undefined} who={host}
          stars={starRules} about={t.difficulty[difficulty].about} best={bestScore} coarse={game.coarse}
          controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
          extra={(
            <LookPicker title={t.looks.title} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
              swatch={(id) => <svg viewBox="0 0 36 36" aria-hidden>{SWATCH[id as LookId]}</svg>} locked={t.looks.locked} onPick={looks.pick} />
          )} onStart={game.start} onExit={onExit} />
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={game.resume} onRestart={game.restart} onExit={onExit} />}
      {phase === 'over' && outcome && (
        <StandardResult t={t} outcome={outcome} title={title} rules={starRules} boss={level?.boss} best={bestScore} still={game.still} goal={hud.goal} who={host}
          subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined}
          lost={{ heading: !level ? t.over(upper(game.state()?.longest ?? '')) : outcome.cause === 'letters' ? t.lost.letters : t.lost.title, hint: outcome.cause === 'letters' ? t.lost.lettersHint : t.lost.hint, tell: outcome.cause === 'letters' ? 'words.letters' : 'words.leaves', icon: <Leaf aria-hidden /> }}
          extra={{ label: t.goalShort, value: outcome.foodEaten ?? 0, tone: 'green' }}
          hasNext={!!onNext} onNext={game.next} onRetry={game.restart} onExit={onExit} />
      )}
    </GameStage>
  );
}

/** The friend's line over the table; where the device has a voice it is a key that says it again. */
function Note({ text, word, more, x, y, w, h, size, can, again, onSay }: NoteView & { can: boolean; again: string; onSay(): void }) {
  const [before, after] = text.split('____');
  const line: ReactNode = (
    <span className="min-w-0 text-balance">
      {before}
      {after !== undefined && <span className={cn('font-black', word ? 'text-success-text' : 'tracking-tighter')}>{word ?? '____'}</span>}
      {after}
      {more && <span className="font-black whitespace-nowrap"> · {more}</span>}
    </span>
  );
  const look = 'absolute flex items-center justify-center gap-2 rounded-2xl border-2 border-border-strong bg-card px-3 text-center leading-[1.2] font-extrabold text-heading';
  const at = { left: x, top: y, width: w, minHeight: h, fontSize: size };
  if (!can) return <p data-note="" className={look} style={at}>{line}</p>;
  return (
    <button type="button" data-note="" aria-label={`${text.replace('____', '…')} ${again}`} className={cn(look, 'cursor-pointer touch-manipulation')} style={at} onClick={onSay}>
      <Volume2 aria-hidden className="size-[1.2em] shrink-0 stroke-[3] text-info-text" />{line}
    </button>
  );
}
