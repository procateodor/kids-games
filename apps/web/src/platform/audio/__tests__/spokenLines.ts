import type { Locale } from '@poiana/shared';
import { STICKERS } from '@/album/stickers';
import { NOUNS, WORDS, nameText } from '@/avatar/names';
import { GAMES } from '@/games/registry';
import { AGAIN as AGAIN_EN } from '@/games/kit/again.en';
import { AGAIN as AGAIN_RO } from '@/games/kit/again.ro';
import { TIPS_BOARD as TIPS_EN } from '@/games/kit/friend/tips.board.en';
import { TIPS_BOARD as TIPS_RO } from '@/games/kit/friend/tips.board.ro';
import { SHELL_STRINGS } from '@/games/kit/strings';
import { introLine, starLine } from '@/games/kit/voice';
import { STRINGS as CARE } from '@/games/care/strings';
import { LEVELS as CARE_LEVELS, planSpots } from '@/games/care/engine/levels';
import { configFromLevel as careConfig } from '@/games/care/engine/config';
import { STRINGS as HOWMANY } from '@/games/howmany/strings';
import { LEVELS as HOWMANY_LEVELS } from '@/games/howmany/engine/levels';
import { configFromLevel as howmanyConfig } from '@/games/howmany/engine/config';
import { createGame as howmanyGame } from '@/games/howmany/engine/game';
import { STRINGS as PIECES } from '@/games/pieces/strings';
import { LEVELS as PIECES_LEVELS } from '@/games/pieces/engine/levels';
import { PICTURES } from '@/games/pieces/engine/pictures';
import { configFromLevel as piecesConfig } from '@/games/pieces/engine/config';
import { STRINGS as TIDY } from '@/games/tidy/strings';
import { LEVELS as TIDY_LEVELS } from '@/games/tidy/engine/levels';
import { configFromLevel as tidyConfig } from '@/games/tidy/engine/config';
import { createGame as tidyGame } from '@/games/tidy/engine/game';
import { STRINGS as SNAP } from '@/games/snap/strings';
import { LEVELS as SNAP_LEVELS } from '@/games/snap/engine/levels';
import { FREE } from '@/games/snap/engine/game';
import { STRINGS as QUIZ } from '@/games/quiz/strings';
import { LEVELS as QUIZ_LEVELS } from '@/games/quiz/engine/levels';
import { MAKERS } from '@/games/quiz/questions/gen';
import { loadBank } from '@/games/quiz/questions/bank';
import { STRINGS as PEBBLES } from '@/games/words/strings';
import { LEVELS as PEBBLES_LEVELS } from '@/games/words/engine/levels';
import { fetchBook } from '@/games/words/words';
import { greeting } from '@/screens/Games/greetings';
import { THINGS } from '@/screens/Games/growth';
import { GAMES_STRINGS } from '@/screens/Games/strings';
import type { CharacterId } from '@poiana/ui';

export interface SpokenLine { at: string; line: string }
interface Titled { id: string; title: Record<Locale, string>; tip?: Record<Locale, string> }
const LEVELS_OF = import.meta.glob<{ LEVELS?: readonly Titled[] }>('/src/games/*/engine/levels.ts', { eager: true });
const STRINGS_OF = import.meta.glob<{ STRINGS?: Record<Locale, { lost?: unknown }> }>('/src/games/*/strings.ts', { eager: true });
type Shell = { starToWin: string };
const FRIENDS: readonly CharacterId[] = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];
const upTo = (n: number, from = 1): number[] => Array.from({ length: n - from + 1 }, (_, i) => from + i);

/**
 * Every line the app can say aloud in a language, as it is written, with where it comes from: put together as the games and
 * the pages put them together. What has a number in it comes with the numbers the levels really have; what is dealt
 * (questions, tasks, shelves) comes from many seeded deals. (A game that begins to say something new adds it here.)
 */
export async function spokenLines(L: Locale): Promise<SpokenLine[]> {
  const out = new Map<string, SpokenLine>();
  const add = (at: string, ...lines: Array<string | null | undefined | false>) => { for (const line of lines) if (line && !out.has(line)) out.set(line, { at, line }); };
  const intro = (at: string, l: Titled, goals: string[]) => add(`${at} ${l.id} intro`, [/[.!?]$/.test(l.title[L]) ? l.title[L] : `${l.title[L]}.`, ...goals, l.tip?.[L]].filter(Boolean).join(' '));
  const stars = (at: string, t: Shell, rules: string[]) => { for (const r of rules) add(`${at} star`, starLine('', { kept: [false] }, ['', r], t.starToWin)); };

  {
    const t = CARE[L];
    for (const l of CARE_LEVELS) {
      const plan = careConfig(l);
      const spots = l.friends.reduce((n, f) => n + planSpots(f), 0);
      intro('care', l, [l.friends.length > 1 ? t.goalFriends(l.friends.length, spots) : t.goalSpots(spots), ...(l.friends.some((f) => (f.wants ?? 0) > 0) ? [t.treats] : []), ...(plan.sunSec ? [t.sun(plan.sunSec)] : [])]);
      stars('care', t, [t.starFinish, plan.sunSec ? t.starSun : t.starScore(plan.par.score), t.starMisses(plan.par.misses)]);
    }
    for (const who of ['tup', 'martinel', 'oac', 'mimi', 'ilinca'] as const) {
      for (const n of upTo(14, 0)) for (const what of [null, 'mud', 'paw', 'paint', 'jam', 'leaf', 'feather', 'petal'] as const) add('care arrives', t.arrives(who, n, false, what as never), t.arrives(who, n, true, what as never, true));
      for (const food of ['carrot', 'apple', 'berry', 'acorn'] as const) add('care asks', t.asks(who, food), t.asks(who, food, true), t.asksNext(food), t.refuses(food));
      for (const how of ['foam', 'rinsed', 'clean', 'full'] as const) add('care done', t.friendDone(who, true, how), t.friendDone(who, false, how));
    }
    for (const tool of ['sponge', 'shower', 'towel', 'brush'] as const) add('care tool', t.took(tool), t.nowTake(tool), t.needs(tool), t.isFor(tool), t.isFor(tool, 'paint'), t.isFor(tool, 'feather'), t.isFor(tool, 'straw' as never));
    for (const n of upTo(6)) add('care more', t.revealed(n), t.crumbs(n));
    add('care', t.under, t.golden, t.sunset);
  }
  {
    const t = HOWMANY[L];
    for (const l of HOWMANY_LEVELS) {
      const plan = howmanyConfig(l);
      intro('howmany', l, [t.goal(plan.tasks, l.lo, l.hi), t.noClock]);
      stars('howmany', t, [t.starMisses(plan.par.misses), t.starFirst(plan.par.first, plan.tasks)]);
      for (const seed of upTo(12)) for (const task of howmanyGame(howmanyConfig(l, seed)).queue) {
        add(`howmany ${l.id}`, t.ask(task, false), t.ask(task, true), t.yes(task), ...[1, -1].flatMap((o) => [t.help(task, o), `${t.help(task, o)} ${t.ask(task, true)}`]));
        if (task.form === 'countAsk') add(`howmany ${l.id}`, `${task.n}. ${t.ask(task, true)}`);
      }
    }
    add('howmany count', ...upTo(20, 0).map(String));
  }
  {
    const t = PIECES[L];
    const shapes = ['circle', 'square', 'triangle', 'rect', 'oval', 'half', 'star', 'heart', 'right', 'para'] as const;
    const hues = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'cream', 'grey', 'teal'] as const;
    for (const l of PIECES_LEVELS) {
      const plan = piecesConfig(l);
      intro('pieces', l, [t.goal(plan.pieces, l.outline, l.turned), t.noClock]);
      stars('pieces', t, [t.starMisses(plan.par.misses), t.starFirst(plan.par.first, plan.pieces)]);
    }
    for (const p of Object.values(PICTURES)) add('pieces whole', p.said[L]);
    for (const o of ['colour', 'neutral', 'shadow'] as const) add('pieces ask', t.ask(o, false), t.ask(o, true));
    for (const s of ['shape', 'size', 'turn', 'place'] as const) add('pieces help', t.help(s as never));
    shapes.forEach((s, i) => hues.forEach((h, j) => add('pieces put', t.label.put(t.label.piece(t.shape(s), t.hue(h), ''), (i + j) % 13))));
    add('pieces', t.handShows, t.pick, t.practice, t.practiceDone);
  }
  {
    const t = TIDY[L];
    for (const l of TIDY_LEVELS) {
      const plan = tidyConfig(l);
      const shelf = l.rounds.some((d) => d.shelf);
      intro('tidy', l, [t.goal(plan.total), ...(l.rounds.length > 1 ? [t.rounds(l.rounds.length)] : []), ...(shelf ? [t.onShelf] : []), ...(l.rounds.some((d) => d.golden) ? [t.hasGold] : [])]);
      stars('tidy', t, [t.starScore(plan.par.score), t.starMisses(plan.par.misses)]);
      for (const seed of upTo(6)) {
        const s = tidyGame(tidyConfig(l, seed));
        const signs = s.bins.map((b) => t.sign(b.rule));
        for (const [round] of l.rounds.entries()) add(`tidy ${l.id}`, t.newLabels(round + 1, signs, shelf, round > 0));
        for (const th of s.things) {
          const name = t.thing(th, s.sized);
          add(`tidy ${l.id}`, t.lifted(name));
          signs.forEach((sign, i) => add(`tidy ${l.id}`, t.wrong(name, sign, false), `${t.wrong(name, sign, false)} ${t.hinted(i + 1)}`));
        }
      }
    }
    add('tidy', ...upTo(40, 0).map(t.sorted), t.wrong('', '', true), t.wrong('', '', false, true), t.lap, t.roundDone(true), t.roundDone(false));
  }
  {
    const t = SNAP[L];
    for (const l of SNAP_LEVELS) {
      intro('snap', l, [t.goal(l.things.length, l.unit), l.crumbs < FREE ? t.slipsAllowed(l.crumbs) : t.slipsFree, ...(l.pick > 1 ? [t.pickRule] : [])]);
    }
  }
  {
    const t = QUIZ[L];
    const ask = (q: { text: string; options: readonly string[] }) => [q.text, ...q.options.map((o, i) => `${'ABCD'[i]}: ${o}.`)].join(' ');
    const told = (at: string, q: { text: string; options: readonly string[]; right: number; why: string }) => {
      const right = q.options[q.right]!;
      add(at, ask(q), t.saidRight(20, q.why), t.saidAlmost(right, q.why), t.saidSpared(right), t.saidHint('Oac', 'C', right), `${t.golden.known} ${t.saidRight(20, q.why)}`, [right, q.why].join('. '));
    };
    for (const l of QUIZ_LEVELS) {
      const helps = t.helps(l.lifelines);
      intro('quiz', l, [t.goal(l.need, l.questions), t.noClock, ...(helps ? [helps] : []), ...(l.extras && !l.tip ? [t.spark.rule(3)] : [])]);
      stars('quiz', t, [t.starWin(l.need, l.questions), t.starAll(l.questions), t.starNoHelp]);
    }
    for (const [subject, facts] of await loadBank(L)) for (const x of facts) told(`quiz ${subject}`, { text: x.q, options: [x.right, ...x.wrong], right: 0, why: x.why });
    for (const [name, make] of Object.entries(MAKERS)) for (const grade of upTo(8)) for (const seed of upTo(12)) told(`quiz made ${name}`, make({ rng: seed * 7919 + grade }, grade, L));
    add('quiz points', ...[10, 20, 30, 40, 50, 60, 80, 100].map((n) => t.saidRight(n, '')));
    add('quiz', t.spark.held, t.golden.said, t.saidHalf(['A', 'C']), t.saidHalf(['B', 'D']), t.thinks('Martinel'), ...upTo(9).map(t.review.said));
  }
  {
    const t = PEBBLES[L];
    const { rounds, clues } = await fetchBook(L);
    for (const l of PEBBLES_LEVELS) {
      const n = rounds.get(l.id)!.length;
      intro('words', l, [`${t.goals[l.idea as keyof typeof t.goals]}${n > 1 ? ` ${t.rounds(n)}` : ''}`, t.leavesGoal(l.leaves, l.grow === 'board' && n < 2 ? null : l.grow)]);
      for (const r of rounds.get(l.id)!) {
        add(`words ${l.id}`, r.text?.replace('____', '…'), r.kind === 'free' && t.note.free(r.need), r.kind === 'mirror' && t.note.mirror);
        for (const [w] of r.put) add('words word', w.replace(/-/g, '').toLocaleLowerCase(L));
      }
    }
    for (const c of Object.values(clues)) add('words clue', c);
    add('words note', ...Object.values(t.note.aim), ...Object.values(t.note.family));
  }
  // every game's start panel (kit/Overlays.tsx, `IntroFrame`), and the card of a level lost (friend/Aid.tsx)
  const { modes, easier } = SHELL_STRINGS[L];
  for (const g of GAMES) {
    const { levels, endless } = await g.load();
    const own = Object.values(LEVELS_OF).find((m) => m.LEVELS?.[0]?.title.ro === levels[0]!.title.ro)!.LEVELS!;
    const tips = new Map(own.map((l) => [l.id, l.tip?.[L]]));
    for (const l of levels) add(`${g.id} ${l.id} panel`, introLine(l.title[L], [l.goal[L]], tips.get(l.id)), introLine(l.title[L], [l.goal[L], easier.start(1)]));
    for (const d of endless?.difficulties ?? []) add(`${g.id} endless`, introLine(`${modes.endless} · ${d.name[L]}`, [d.about[L]]));
  }
  for (const [cause, tellings] of Object.entries(L === 'ro' ? AGAIN_RO : AGAIN_EN)) for (const [title, advice] of tellings) add(`lost ${cause}`, `${title} ${advice}`.trim());
  const lines = (at: string, v: unknown): void => {
    if (typeof v === 'string') add(at, v);
    else if (typeof v === 'function') { for (const n of [1, 2, 5, 21]) lines(at, (v as (...a: number[]) => unknown)(n, n + 3, 8)); }
    else if (v && typeof v === 'object') for (const x of Object.values(v)) lines(at, x);
  };
  for (const [file, m] of Object.entries(STRINGS_OF)) lines(`lost ${file}`, m.STRINGS?.[L].lost);
  for (const [key, how] of Object.entries(L === 'ro' ? TIPS_RO : TIPS_EN)) lines(`tip ${key}`, how);
  const s = GAMES_STRINGS[L];
  for (const g of GAMES) add(`meet ${g.id}`, g.tagline[L]);
  for (const k of STICKERS) add(`album ${k.id}`, k.name[L], k.ask[L]);
  for (const who of FRIENDS) for (const day of upTo(3)) add(`hub ${who}`, `${greeting(who, day * 86_400_000, L)} ${s.today.goal(day * 10 + 12)}`);
  for (const thing of THINGS) add('hub grown', `${s.today.titles.go} ${s.meadow.grew([thing.name[L]])}`);
  for (const n of [2, 3, 4, 9]) add('hub grown', `${s.today.titles.go} ${s.meadow.grew(THINGS.slice(0, n).map((x) => x.name[L]))}`);
  for (const g of GAMES) add('hub first', `${s.today.titles.first} ${s.today.first(g.title[L])}`);
  add('hub', ...[1, 2, 11, 21, 50].map((n) => `${s.today.titles.go} ${s.today.goal(n)}`), `${s.today.titles.back} ${s.today.back}`, `${s.today.titles.rest} ${s.today.rest(100)}`, `${s.today.titles.done} ${s.today.done}`, `${s.today.titles.again} ${s.today.again}`, `${s.today.titles.new} ${s.today.new}`, `${s.today.titles.new} ${s.today.soft}`, `${s.today.titles.new} ${s.today.again}`);
  for (const noun of NOUNS) for (const word of WORDS) add('name', nameText({ noun, word }, L));
  return [...out.values()];
}
