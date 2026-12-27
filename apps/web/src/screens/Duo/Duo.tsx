import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { cn } from '@poiana/ui';
import { useTranslation } from 'react-i18next';
import { useCloset } from '@/avatar/useCloset';
import type { Difficulty } from '@/games/kit/types';
import type { Locale } from '@poiana/shared';
import { DuelTurn, turnWatch, type Duel } from '@/games/kit/duel';
import { PadWords } from '@/games/kit/padWords';
import { useGameSound } from '@/games/kit/run';
import { useCoarsePointer } from '@/games/kit/useCoarsePointer';
import { SHELL_STRINGS } from '@/games/kit/strings';
import '@/games/kit/strayPress';
import '@/games/kit/guards';
import type { GameOutcome } from '@/games/kit/types';
import { gamePath, type GameMeta, type GameModule } from '@/games/registry';
import { DEV_TOOLS } from '@/platform/devTools';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { cameFromPage } from '@/screens/Play/left';
import { usePadWords } from '@/screens/Play/usePadWords';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import '@/design/ui.css';
import './duo.css';
import type { BothProps } from './both/Both';
import { seatOn, seatsFor, type Seat, type When } from './both/seats';
import { Done, Frame } from './Done';
import { LeaveTurn } from './Leave';
import { anyMade, readKids } from './kids';
import { End } from './End';
import { HandOver } from './HandOver';
import { createLive } from './live';
import { FRESH, SIDES, across, isOver, liliesFor, marksFor, newMatch, nextTime, whoseTurn, withCheers, withTurn, type Match, type Played, type Side, type Way } from './match';
import { DUO_PATH, type AT_ONCE } from './paths';
import { NO_PINCH, useWhole } from './both/zoom';
import { useBack } from './useBack';
import { Setup, soundToAsk, type PlayerChoice } from './Setup';
import { DuoSound } from './sound';
import { facesOf, useDuo } from './store';
import { DUO_STRINGS } from './strings';
import { TurnBar } from './TurnBar';
import { HELP, isTurnOver, playedIn, pointsOf, shortened, spent, type Run, type TurnRule } from './turns';

/** „Gata!” over the end of a turn, with its lilies, while the game's own friend is still glad behind it. */
const DONE_MS = 1300;
/** The pond has come up over the game (duo-fade in duo.css, and a little). */
const COVER_MS = 240;
/** How long a press on a way to play waits for the parted screen on a line that hangs, before the two take turns instead. */
const PART_MS = 8000;

/** The two are asked, a turn is handed over, played, over; and after the last the picnic. */
type Stage = 'setup' | 'pond' | 'play' | 'done' | 'end';

/** The screen parted between the two comes on its own, where there is room for it: a phone never fetches it. */
let half: ComponentType<BothProps> | null = null;
const bothAtOnce = async () => (half ??= (await import('./both/Both')).Both);

const PLAYERS: Readonly<Record<Side, PlayerChoice>> = { left: { pace: 'calm', help: false }, right: { pace: 'calm', help: false } };
const PACES: readonly Difficulty[] = ['calm', 'classic', 'turbo'];
const chance = () => Math.floor(Math.random() * 0x7fffffff);
const query = (name: string) => (DEV_TOOLS && typeof location !== 'undefined' ? new URLSearchParams(location.search).get(name) : null);

/**
 * `/joaca/<slug>/in-doi`: two children, one device, three turns each at a game without end. The match and all that goes
 * on from one to the next live here and end with the page: no run played on it reaches the store that keeps the child's
 * points, hearts, quests, records and league, because the half of the runs are another child's. Only the two friends
 * they chose stay on the device (store.ts).
 */
export function Duo({ game, module, rule: whole }: { game: GameMeta; module: GameModule; rule: TurnRule }) {
  const { t } = useTranslation('shell');
  useLibraryPage();
  const navigate = useNavigate();
  const locale = useSettings((s) => s.locale) as Locale;
  const s = DUO_STRINGS[locale];
  const title = game.title[locale];
  useDocumentTitle(`${s.title} · ${t('seo.game', { title })}`);
  const still = useReducedMotionSetting(useSettings((x) => x.reducedMotion));
  const coarse = useCoarsePointer();
  const padWords = usePadWords(game.id, locale);
  const { sound } = useGameSound((level) => new DuoSound(level));
  const rule = useMemo(() => { const n = Number(query('turn')); return n > 0 ? shortened(whole, n) : whole; }, [whole]);

  const seats = useDuo();
  // both at once, a half of the screen each: where the game is made for it and the screen has the room
  const [screen, setScreen] = useState(() => [window.innerWidth, window.innerHeight] as const);
  useEffect(() => {
    const read = () => setScreen([window.innerWidth, window.innerHeight]);
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);
  const places = whole.both ? seatsFor(...screen, coarse) : [];
  const held = screen[0] >= screen[1] ? 'wide' : 'tall';
  const seat = seatOn(seats[held], places);
  const ghosts = seats.ghosts !== false;
  // (from a card that says „Amândoi deodată” that way is chosen, unless they have chosen turns themselves: the large key gave turns)
  const { state } = useLocation() as { state: Partial<typeof AT_ONCE> | null };
  const when: When = (seats.both ?? state?.atOnce) && seat ? seat : 'turns';
  const [Both, setBoth] = useState<ComponentType<BothProps> | null>(() => half);
  const wants = when !== 'turns';
  const roomy = places.length > 0;
  useEffect(() => { if (roomy) void bothAtOnce().then((it) => setBoth(() => it), () => undefined); }, [roomy]);
  // (pressed before the parted screen had come, they were given turns one after the other, which nobody had asked for)
  const [waiting, setWaiting] = useState<Way | null>(null);
  const sit = (at: When) => { setWaiting(null); seats.sit(at === 'turns' ? { both: false } : { both: true, [held]: at }); sound.unlock(); sound.chosen(); };
  /** The match being played is one of both at once: it stays so, however the screen is turned. */
  const [parted, setParted] = useState(false);
  // (a window made too small in the middle of it keeps the way they sat)
  const last = useRef<Seat>('side');
  useEffect(() => { if (seat) last.current = seat; }, [seat]);
  const [players, setPlayers] = useState(PLAYERS);
  // (on one course they go at one pace, the calmer of the two that were chosen, and a press on either's choice is for both)
  const linked = wants && whole.both === 'one';
  const pair = useMemo<typeof players>(() => {
    if (!linked || players.left.pace === players.right.pace) return players;
    const pace = PACES.find((p) => p === players.left.pace || p === players.right.pace)!;
    return { left: { ...players.left, pace }, right: { ...players.right, pace } };
  }, [linked, players]);
  const [between, setBetween] = useState(FRESH);
  const [stage, setStage] = useState<Stage>('setup');
  // (nobody changes in the middle of a match: while they sit down, and only then, the children are read again when another tab
  // has added one, taken one off, or given one another character)
  const closet = !!useCloset(useMemo(anyMade, []));
  const [kids, setKids] = useState(() => readKids(closet));
  const inClass = useSettings((x) => x.classroomMode);
  useEffect(() => {
    if (stage !== 'setup') return;
    const read = (e?: Event) => { if (!(e instanceof StorageEvent) || e.key === null || /^poiana\.(who|avatar)\./.test(e.key)) setKids(readKids(closet)); };
    const shown = () => { if (!document.hidden) read(); };
    read();
    window.addEventListener('storage', read);
    document.addEventListener('visibilitychange', shown);
    return () => { window.removeEventListener('storage', read); document.removeEventListener('visibilitychange', shown); };
  }, [stage, closet, inClass]);
  const faces = useMemo(() => facesOf(seats, kids), [seats, kids]);
  const [match, setMatch] = useState<Match | null>(null);
  /** Whether to stop here is being asked, over a game that is paused. */
  const [asking, setAsking] = useState(false);
  /** The match as the board under the hand-over has it: the next one's game comes once the pond has covered the last. */
  const [board, setBoard] = useState<Match | null>(null);
  /** How many matches have begun on this page, and the course of the one being played. */
  const [nth, setNth] = useState(0);
  const [course, setCourse] = useState(chance);

  const begin = (way: Way, from = between) => {
    setWaiting(null);
    // a butterfly chooses who begins the first; after that they take turns at it
    const first = match ? across(match.first) : SIDES[chance() % 2]!;
    if (!nth) {
      // (the question about the sound stood over these keys: begun without an answer, it was asked once more)
      const { soundAsked, set } = useSettings.getState();
      if (soundToAsk()) set('soundAsked', soundAsked + 1);
    }
    sound.unlock();
    sound.chosen();
    setCourse(chance());
    setNth((n) => n + 1);
    let m = newMatch(way, first, { left: players.left.help, right: players.right.help }, from);
    // (a dev-tools build: `?played=4` opens a match with its first turns behind it, to look at how it ends)
    for (let i = Number(query('played')); i > 0; i--) m = withTurn(m, { lilies: i % 2 + 2, plain: i % 2 + 2, points: 1, count: 2, row: 0 });
    // (no way to part this screen, or its part of the app did not come: they take turns)
    setParted(wants && !!Both);
    setMatch(m);
    setBoard(m);
    setStage('pond');
  };
  const begins = useRef(begin);
  useLayoutEffect(() => { begins.current = begin; });
  useEffect(() => {
    if (!waiting) return;
    const go = () => begins.current(waiting);
    // (begun from the render that has it: in the one before, it is not there yet and they would take turns)
    if (Both) { go(); return; }
    let on = true;
    // (asked for once more: the first time it may have been lost on the way)
    void bothAtOnce().then((it) => { if (on) setBoth(() => it); }, () => { if (on) go(); });
    const id = window.setTimeout(go, PART_MS);
    return () => { on = false; window.clearTimeout(id); };
  }, [waiting, Both]);
  useEffect(() => {
    if (parted || stage !== 'pond' || board === match) return;
    const id = window.setTimeout(() => setBoard(match), COVER_MS);
    return () => window.clearTimeout(id);
  }, [parted, stage, board, match]);
  // (kit/duel.ts: what a game remembers of its last run is the other child's here)
  useLayoutEffect(() => { turnWatch.on = true; return () => { turnWatch.on = false; }; }, []);
  /** Two at once ask over both halves (Both.tsx). */
  const [asked, setAsked] = useState(false);
  const backOf = useRef<() => boolean>(() => false);
  const holdTurn = useRef(() => {});
  const [resting, setResting] = useState(false);
  const paused = useCallback(() => { setResting(true); return () => setResting(false); }, []);
  const { drop, steps } = useBack(stage === 'pond' || stage === 'play' || stage === 'done', asking || asked || resting, () => {
    // (where they were being asked already, that was the first)
    if (parted) { if (backOf.current()) leave(); return; }
    if (asking || resting) { leave(); return; }
    if (stage === 'play') holdTurn.current(); else setAsking(true);
  });
  const leave = () => {
    // (a step back where the game's page is right behind, as from a level: Play/left.ts)
    if (cameFromPage(state)) void navigate(-steps); else drop(() => void navigate(gamePath(game.slug), { replace: true }));
  };
  const other = () => drop(() => void navigate(DUO_PATH));

  /* ---------- the turn in play ---------- */

  const side = match ? whoseTurn(match) : 'left';
  const pace = players[side].pace;
  const marks = useMemo(() => (match ? marksFor(match, rule.marks[pace]) : rule.marks[pace]), [match, rule, pace]);
  const [live] = useState(createLive);
  const startKey = useRef(() => {});
  const run = useRef<Run | null>(null);
  const claps = useRef(0);
  const [played, setPlayed] = useState<Played | null>(null);
  const start = () => {
    run.current = null;
    claps.current = 0;
    live.reset();
    setStage('play');
    startKey.current();
  };
  useEffect(() => {
    if (stage !== 'play') return;
    let score = 0;
    let open = 1;
    turnWatch.step = (now) => {
      const r = now as Run;
      run.current = r;
      const gain = (r.score ?? 0) - score;
      score = r.score ?? 0;
      const lilies = liliesFor(marks, pointsOf(rule, r));
      live.tell(lilies, spent(rule, r));
      for (; open < lilies; open++) sound.bloom(open + 1, side);
      // the turn ends as a run that is won: the game's friend is glad, and the game closes it as it closes any other
      if (r.status === 'playing' && isTurnOver(rule, r, gain)) r.status = 'won';
    };
    return () => { turnWatch.step = null; };
  }, [stage, rule, marks, side, live, sound]);
  // (a run that is left reports as well, and a turn is counted once: only the one being played has a say)
  const finish = (o: GameOutcome) => {
    if (stage !== 'play') return;
    setPlayed(playedIn(rule, pace, marks, run.current, o));
    setStage('done');
  };
  useEffect(() => {
    if (stage !== 'done' || !played) return;
    const id = window.setTimeout(() => {
      setMatch((m) => m && withTurn(withCheers(m, across(whoseTurn(m)), claps.current), played));
      setStage('pond');
    }, DONE_MS);
    return () => window.clearTimeout(id);
  }, [stage, played]);

  /* ---------- what the game's own bar and start panel are told (kit/duel.ts) ---------- */

  const [how, setHow] = useState<Element | null>(null);
  const turn = board?.turns.length ?? 0;
  const at = board ? whoseTurn(board) : 'left';
  const key = `${nth}-${turn}`;
  const duel = useMemo<Duel>(() => ({
    ready: (go) => { startKey.current = go; },
    how,
    hold: (pause) => { holdTurn.current = pause; },
    paused,
    bar: <TurnBar key={key} live={live} side={at} faces={faces} s={s} still={still} onCheer={() => { claps.current++; sound.clap(); }} />,
  }), [how, key, live, at, faces, s, still, sound, paused]);

  /* ---------- the end ---------- */

  const picnic = () => {
    if (!match || stage !== 'pond') return;
    setBetween(nextTime(match, between));
    sound.feast();
    setStage('end');
  };

  const player = (who: Side, choice: PlayerChoice) => {
    // (a head start and a bridge were measured on the two as they played: with another pace they begin anew)
    if (choice.pace !== pair[who].pace || choice.help !== pair[who].help) setBetween(FRESH);
    setPlayers(linked ? { left: { ...pair.left, pace: choice.pace }, right: { ...pair.right, pace: choice.pace }, [who]: choice } : { ...players, [who]: choice });
    sound.unlock();
    sound.chosen();
  };
  const paces = (module.endless?.difficulties ?? []).map((d) => ({ id: d.id, name: d.name[locale] }));

  // (two hands choose at the same time as soon as both can sit down here)
  const noPinch = stage === 'setup' ? places.length > 0 : parted;
  useWhole(noPinch);
  return (
    <div data-ui data-duo={stage} className={cn('fixed inset-0 isolate overflow-hidden bg-background text-foreground select-none', noPinch && NO_PINCH)}>
      {stage === 'setup' || !match ? (
        <Setup game={title} kids={kids} paces={paces} faces={faces} players={pair} s={s} shell={nth ? null : SHELL_STRINGS[locale]} still={still} places={places} when={when} ghosts={ghosts} easier={linked} onWhen={sit} onGhosts={(on) => { seats.sit({ ghosts: on }); sound.unlock(); sound.chosen(); }}
          onFace={(who, face) => { seats.choose(who, face, kids); sound.unlock(); sound.chosen(); }} onPlayer={player} waiting={waiting} onStart={(way) => { if (wants && !Both) { sound.unlock(); setWaiting(way); } else begin(way); }} onClose={leave} />
      ) : parted && Both ? (
        <Both key={nth} module={module} game={game.id} rule={rule} match={match} next={between} players={pair} faces={faces} course={course} seats={places} seat={seat ?? last.current} ghosts={ghosts}
          onSeat={sit} onGhosts={(on) => seats.sit({ ghosts: on })} s={s} locale={locale} still={still} coarse={coarse} sound={sound} padWords={padWords} autopilot={query('bot') === '1'} ended={stage === 'end'}
          onRound={(turns) => setMatch((m) => m && turns.reduce(withTurn, m))} onAsk={setAsked} backRef={backOf} onPicnic={picnic} onAgain={() => begin(match.way)} onChange={() => setStage('setup')} onOther={other} onLeave={leave} />
      ) : stage === 'end' ? (
        <End match={match} next={between} game={game.id} faces={faces} s={s} still={still}
          onAgain={() => begin(match.way)} onChange={() => setStage('setup')} onOther={other} onClose={leave} />
      ) : (
        <>
          {board && !isOver(board) && (
            <div className="size-full" inert={stage !== 'play' || asking}>
              <DuelTurn.Provider value={duel}>
                <PadWords.Provider value={padWords}>
                  <module.Game
                    key={key}
                    mode="endless"
                    difficulty={players[at].pace}
                    boosts={players[at].help ? HELP : undefined}
                    // both meet the same course in a round, but where the second would have seen it
                    seed={(course + Math.floor(turn / 2) * 7919 + (rule.own ? (turn % 2) * 104729 : 0)) >>> 0}
                    autopilot={query('bot') === '1'}
                    locale={locale}
                    className="size-full"
                    onExit={() => setAsking(true)}
                    onFinish={finish}
                  />
                </PadWords.Provider>
              </DuelTurn.Provider>
            </div>
          )}
          {stage !== 'pond' && <Frame side={side} />}
          {asking && stage !== 'pond' && (
            <LeaveTurn s={s} still={still} onStay={() => setAsking(false)} onGo={leave} />
          )}
          {stage === 'done' && played && <Done lilies={played.lilies} side={side} s={s} still={still} />}
          {stage === 'pond' && (
            <HandOver key={`${nth}-${match.turns.length}`} match={match} chance={nth === 1 && !match.turns.length} faces={faces} s={s} still={still} coarse={coarse} sound={sound} how={setHow} onStart={start} onPicnic={picnic} leaving={asking} onAsk={setAsking} onLeave={leave} />
          )}
        </>
      )}
    </div>
  );
}
