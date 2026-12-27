import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale } from '../kit/types';
import type { CallBy, Cause, MoveId } from './engine/types';

type Plain = Exclude<MoveId, 'sig' | 'own'>;
/** What a nudge did, for the line under the picture. */
export interface NudgeSaid { mine: boolean; who: string; move: string; ok: boolean; force: number; shift: number; blocked: boolean; slip: number }

/**
 * The Tournament's own words (D-199), Romanian first, English second, on top of the words every game shares
 * (kit/strings.ts): `STRINGS[locale]` holds both. The camp's words are a file apart (camp/strings.ts), fetched with it.
 */
export interface ArenaStrings extends ShellStrings {
  game: string;
  goal: () => string;
  goalBoss: (sig: string, about: string) => string;
  /** The match's length and what the referee does when the turns run out. */
  goalLength: (turns: number) => string;
  goalShort: string;
  starSteady: string;
  starTurns: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  /** A move's name on its key (short) and what it does, said once to a screen reader. */
  move: Record<Plain, { name: string; about: string }>;
  tray: string;
  sure: string;
  chance: (n: number) => string;
  cost: (n: number) => string;
  /** A key's whole name: the move, its chance, its cost and why it cannot be made now. */
  keyLabel: (name: string, chance: number, cost: number, why: string | null) => string;
  /** What a key would do if it lands now: the rival into the pond, or the white flag. */
  ends: Record<'pond' | 'flag', string>;
  why: Record<'far' | 'near' | 'breath' | 'edge' | 'wait', string>;
  turn: { you: string; acting: string; rival: string };
  intro: {
    champion: string; level: (n: number) => string; coins: (n: number) => string; camp: string; campAbout: string; points: (n: number) => string;
    rival: (name: string, manner: string) => string; /** (`lent`: the champion is lent strength for this match as well, engine/save.ts) */
    support: (pct: number, lent: boolean) => string; make: string;
  };
  maker: { title: string; about: string; done: string };
  line: {
    start: (first: boolean, rival: string) => string;
    walk: (mine: boolean, who: string, move: Plain) => string;
    rest: (mine: boolean, who: string, gain: number) => string;
    brace: (mine: boolean, who: string, gain: number) => string;
    cheer: (mine: boolean, who: string, ok: boolean) => string;
    nudge: (n: NudgeSaid) => string;
    out: (won: boolean, who: string, cause: Exclude<Cause, 'call'>) => string;
    /** A few turns before the referee's call, and the call itself. */
    soon: (left: number) => string;
    refCall: (won: boolean, who: string, by: CallBy) => string;
    sig: (sig: string, about: string) => string;
    wobbly: string;
    yourTurn: string;
  };
  call: { hit: string; miss: string; splash: string; flag: string; wobbly: string; blocked: string; level: (n: number) => string; cheer: string; soon: (left: number) => string; whistle: string };
  lost: Record<Cause, { title: string; hint: string }>;
  lostMore: { support: (pct: number, lent: boolean) => string; camp: (points: number) => string };
  wonSay: (coins: number, xp: number) => string;
  levelSay: (level: number, points: number) => string;
  stats: ShellStrings['stats'] & { coins: string };
  boardLabel: (p: { me: number; rival: number; name: string; bal: number; maxBal: number; breath: number; maxBreath: number; rBal: number; rMaxBal: number; rBreath: number; rMaxBreath: number; turn: 'you' | 'rival' | 'none'; paused: boolean; out: 'you' | 'rival' | null; how: Cause | null; turns: number; limit: number; /** How the flowers of the child's own move stand (own/words.ts), with a space before it, or nothing. */ own?: string }) => string;
}

const shell = SHELL_STRINGS;
const roSteps = (n: number) => roCount(n, 'pas', 'pași');
const enSteps = (n: number) => enCount(n, 'spot', 'spots');

export const STRINGS: Record<Locale, ArenaStrings> = {
  ro: {
    ...shell.ro,
    unit: (n) => `Liga ${n}`,
    level: (n) => `Meciul ${n}`,
    game: 'Turnirul',
    // (no name here: „împinge-l pe” does not fit every rival, and the rival stands right beside with its own)
    goal: () => 'Împinge rivalul de pe buștean sau obosește-l de tot.',
    goalBoss: (sig, about) => `Mișcarea campionului: ${sig} (${about}).`,
    goalLength: (n) => `Cel mult ${roCount(n, 'tură', 'ture')}, apoi câștigă cine stă mai în față.`,
    goalShort: 'Ture',
    starSteady: 'Nu lăsa echilibrul să scadă sub o treime',
    starTurns: (n) => `Câștigă în cel mult ${roCount(n, 'tură', 'ture')}`,
    controlsKeys: 'Tastele 1–9 aleg mișcarea, iar 0 e mișcarea ta, când e gata. Săgețile mută selecția, iar Enter o alege. P pune pauză. Nu te grăbește nimeni.',
    controlsTouch: 'Atinge o mișcare. Nu te grăbește nimeni.',
    move: {
      fwd: { name: 'Înainte', about: 'un pas spre rival' },
      back: { name: 'Înapoi', about: 'un pas înapoi' },
      hop: { name: 'Salt', about: 'doi pași înainte' },
      tap: { name: 'Atingere', about: 'o gâdilătură: ghiont mic, ia 3 suflu rivalului' },
      push: { name: 'Împinge', about: 'mută rivalul un pas și îl urmezi' },
      shove: { name: 'Brânci', about: 'mută rivalul doi pași; dacă ratezi, te clatini' },
      brace: { name: 'Proptește', about: 'îți revine echilibrul, iar următorul ghiont e înjumătățit' },
      cheer: { name: 'Salută', about: 'dacă reușește, următorul tău ghiont are +20% și rivalul e zăpăcit' },
      rest: { name: 'Odihnă', about: 'îți tragi sufletul' },
    },
    tray: 'Mișcările tale',
    sure: 'sigur',
    chance: (n) => `șansă ${n}%`,
    cost: (n) => (n > 0 ? `costă ${n} suflu` : 'nu costă suflu'),
    keyLabel: (name, chance, cost, why) => `${name}: ${chance >= 100 ? 'reușește sigur' : `șansă ${chance}%`}, ${cost > 0 ? `costă ${cost} suflu` : 'nu costă suflu'}${why ? `. Acum nu se poate: ${why}` : ''}`,
    ends: { pond: 'Dacă reușește, rivalul ajunge în iaz', flag: 'Dacă reușește, rivalul ridică steagul alb' },
    why: { far: 'ești prea departe', near: 'ești prea aproape', breath: 'nu ai destul suflu', edge: 'nu mai ai loc în spate', wait: 'așteaptă-ți rândul' },
    turn: { you: 'Rândul tău', acting: 'Muți tu', rival: 'Mută rivalul' },
    intro: {
      champion: 'Campionul tău', level: (n) => `nivelul ${n}`, coins: (n) => roCount(n, 'bănuț', 'bănuți'), camp: 'Tabăra', campAbout: 'Campionul, echipamentul, prăvălia și trofeele',
      points: (n) => `${roCount(n, 'punct', 'puncte')} de pus`,
      rival: (name, manner) => `Rival: ${name}, ${manner}`,
      support: (pct, lent) => `Publicul te susține (+${pct}% la fiecare șansă)${lent ? ' și îți împrumută putere' : ''}.`,
      make: 'Fă-ți campionul',
    },
    maker: { title: 'Fă-ți campionul', about: 'Alege un animal, culorile, modelul și o poreclă. Le poți schimba oricând în tabără.', done: 'Gata, la buștean!' },
    line: {
      start: (first, rival) => (first ? 'Meciul începe. Tu muți primul.' : `Meciul începe. ${rival} mută primul.`),
      walk: (mine, who, move) => (mine
        ? { fwd: 'Faci un pas înainte.', back: 'Faci un pas înapoi.', hop: 'Sari doi pași înainte.' }[move as 'fwd' | 'back' | 'hop']
        : `${who} ${{ fwd: 'face un pas înainte', back: 'face un pas înapoi', hop: 'sare doi pași înainte' }[move as 'fwd' | 'back' | 'hop']}.`),
      rest: (mine, who, gain) => (mine ? `Îți tragi sufletul: +${gain} suflu.` : `${who} își trage sufletul.`),
      brace: (mine, who, gain) => (mine ? `Te proptești: +${gain} echilibru, iar următorul ghiont e înjumătățit.` : `${who} se proptește: următorul tău ghiont e înjumătățit.`),
      cheer: (mine, who, ok) => (mine
        ? (ok ? 'Publicul te aclamă! Următorul tău ghiont: +20%, iar rivalul e zăpăcit.' : 'Ai salutat, dar publicul se uita în altă parte.')
        : (ok ? `${who} salută: următorul lui ghiont are +20%, iar tu ești zăpăcit.` : `${who} salută, dar publicul se uita în altă parte.`)),
      nudge: ({ mine, who, move, ok, force, shift, blocked, slip }) => {
        if (!ok) return mine ? `${move}: ai ratat.${slip > 0 ? ` Te-ai clătinat: −${slip} echilibru.` : ''}` : `${who} ratează${move && ` (${move})`}.${slip > 0 ? ' Se clatină singur.' : ''}`;
        const moved = shift > 0 ? ` și ${mine ? 'dă' : 'dai'} ${shift === 1 ? 'un pas' : roSteps(shift)} înapoi` : '';
        const pad = blocked ? ' Proptirea a înjumătățit ghiontul.' : '';
        return mine ? `${move}: reușit! ${who} pierde ${force} echilibru${moved}.${pad}` : `${who} reușește${move && ` (${move})`}: pierzi ${force} echilibru${moved}.${pad}`;
      },
      out: (won, who, cause) => (cause === 'pond'
        ? (won ? `Pleoșc! ${who} a ajuns în iaz și iese râzând, cu un nufăr pe cap.` : 'Pleoșc! Ai ajuns în iaz. Ieși râzând, cu un nufăr pe cap.')
        : (won ? `${who} a obosit: se așază și flutură steagul alb.` : 'Ai obosit: te așezi și fluturi steagul alb.')),
      soon: (left) => (left <= 1 ? 'Ultima ta tură! Apoi arbitrul fluieră: câștigă cine stă mai în față.' : `Mai ai ${roCount(left, 'tură', 'ture')} până la fluierul arbitrului. Câștigă cine stă mai în față.`),
      refCall: (won, who, by) => `Fluier final! ${by === 'ground' ? (won ? `Stai mai în față decât ${who}` : `${who} stă mai în față`) : by === 'balance' ? `Stați la fel de în față, dar ${won ? 'ai' : `${who} are`} mai mult echilibru` : 'Egalitate deplină'}`
        + (won ? `: ${by === 'tie' ? 'arbitrul îi dă meciul campionului tău' : 'meciul e al tău'}, cu o stea. Frumos jucat!` : ' și ia meciul. Ai ținut bine până la capăt!'),
      sig: (sig, about) => `${sig}: ${about}.`,
      wobbly: 'Te clatini! Proptește-te ca să-ți revii.',
      yourTurn: 'E rândul tău.',
    },
    call: { hit: 'Reușit!', miss: 'Ratat!', splash: 'Pleoșc!', flag: 'Steag alb!', wobbly: 'Te clatini!', blocked: 'Proptit!', level: (n) => `Nivel ${n}!`, cheer: 'Urale!', soon: (left) => (left <= 1 ? 'Ultima tură!' : `Încă ${left} ture!`), whistle: 'Fluier final!' },
    lost: {
      pond: { title: 'Pleoșc! Ai ajuns în iaz', hint: 'Proptește-te când echilibrul scade spre o treime, iar aproape de capătul bușteanului împinge tu primul.' },
      flag: { title: 'Ai fluturat steagul alb', hint: 'Când te clatini, păstrează măcar 4 suflu: odihnește-te sau proptește-te din timp.' },
      call: { title: 'Fluier final: rivalul stătea mai bine', hint: 'Când se termină turele, câștigă cine stă mai în față pe buștean, apoi cine are mai mult echilibru. Împinge rivalul înapoi și nu ceda teren spre final.' },
    },
    lostMore: { support: (pct, lent) => `Data viitoare publicul te susține (+${pct}% la fiecare șansă)${lent ? ' și îți împrumută putere' : ''}.`, camp: (n) => (n > 0 ? `În tabără ai ${roCount(n, 'punct', 'puncte')} de pus, ca să fii mai puternic.` : 'În tabără poți lua echipament mai bun.') },
    wonSay: (coins, xp) => `Ai câștigat ${roCount(coins, 'bănuț', 'bănuți')} și ${xp} experiență.`,
    levelSay: (level, points) => `Campionul tău a ajuns la nivelul ${level}: ai ${roCount(points, 'punct', 'puncte')} de pus în tabără.`,
    stats: { ...shell.ro.stats, coins: 'Bănuți' },
    boardLabel: (p) => `Turnirul${p.paused ? ', în pauză' : ''}. Bușteanul are 9 locuri. `
      + (p.how === 'call' ? `Arbitrul a încheiat meciul: ${p.out === 'rival' ? 'ai câștigat tu' : `a câștigat ${p.name}`}. Tu ești pe locul ${p.me}, ${p.name} pe locul ${p.rival}. `
        : p.out === 'you' ? (p.how === 'pond' ? `Tu ești în iaz, ${p.name} pe locul ${p.rival}. ` : `Tu ai ridicat steagul alb, ${p.name} e pe locul ${p.rival}. `)
          : p.out === 'rival' ? (p.how === 'pond' ? `Tu ești pe locul ${p.me}, ${p.name} e în iaz. ` : `Tu ești pe locul ${p.me}, ${p.name} a ridicat steagul alb. `)
            : `Tura ${Math.min(p.turns + 1, p.limit)} din ${p.limit}. Tu ești pe locul ${p.me}, ${p.name} pe locul ${p.rival}. `)
      + `Tu: echilibru ${p.bal} din ${p.maxBal}, suflu ${p.breath} din ${p.maxBreath}. ${p.name}: echilibru ${p.rBal} din ${p.rMaxBal}, suflu ${p.rBreath} din ${p.rMaxBreath}.`
      + (p.own ?? '') + (p.turn === 'you' ? ' E rândul tău.' : p.turn === 'rival' ? ` Mută ${p.name}.` : ''),
  },
  en: {
    ...shell.en,
    unit: (n) => `League ${n}`,
    level: (n) => `Match ${n}`,
    game: 'The Tournament',
    goal: () => 'Push your rival off the log, or tire it out.',
    goalBoss: (sig, about) => `The champion's own move: ${sig} (${about}).`,
    goalLength: (n) => `At most ${enCount(n, 'turn', 'turns')}, then whoever stands farther forward wins.`,
    goalShort: 'Turns',
    starSteady: 'Never let your balance fall under a third',
    starTurns: (n) => `Win within ${enCount(n, 'turn', 'turns')}`,
    controlsKeys: 'Keys 1–9 choose a move, and 0 is your own move once it is ready. The arrows move the selection and Enter takes it. P pauses. Nobody is hurrying you.',
    controlsTouch: 'Tap a move. Nobody is hurrying you.',
    move: {
      fwd: { name: 'Forward', about: 'a step towards the rival' },
      back: { name: 'Back', about: 'a step back' },
      hop: { name: 'Hop', about: 'two spots forward' },
      tap: { name: 'Tap', about: 'a tickle: a small nudge that takes 3 of the rival\'s breath' },
      push: { name: 'Push', about: 'moves the rival a spot and you follow' },
      shove: { name: 'Shove', about: 'moves the rival two spots; a miss makes you stumble' },
      brace: { name: 'Brace', about: 'you get balance back and the next nudge on you is halved' },
      cheer: { name: 'Cheer', about: 'if it works, your next nudge has +20% and the rival is flustered' },
      rest: { name: 'Rest', about: 'you catch your breath' },
    },
    tray: 'Your moves',
    sure: 'sure',
    chance: (n) => `${n}% chance`,
    cost: (n) => (n > 0 ? `costs ${n} breath` : 'costs no breath'),
    keyLabel: (name, chance, cost, why) => `${name}: ${chance >= 100 ? 'sure to work' : `${chance}% chance`}, ${cost > 0 ? `costs ${cost} breath` : 'costs no breath'}${why ? `. Not now: ${why}` : ''}`,
    ends: { pond: 'If it works, the rival lands in the pond', flag: 'If it works, the rival waves the white flag' },
    why: { far: 'you are too far', near: 'you are too near', breath: 'not enough breath', edge: 'no room behind you', wait: 'wait for your turn' },
    turn: { you: 'Your turn', acting: 'Your move', rival: "Rival's move" },
    intro: {
      champion: 'Your champion', level: (n) => `level ${n}`, coins: (n) => enCount(n, 'coin', 'coins'), camp: 'Camp', campAbout: 'Your champion, the gear, the shop and the trophies',
      points: (n) => `${enCount(n, 'point', 'points')} to place`,
      rival: (name, manner) => `Rival: ${name}, ${manner}`,
      support: (pct, lent) => `The crowd is behind you (+${pct}% on every chance)${lent ? ' and lends you strength' : ''}.`,
      make: 'Make your champion',
    },
    maker: { title: 'Make your champion', about: 'Choose an animal, its colours, a pattern and a nickname. You can change them in the camp at any time.', done: 'Ready, to the log!' },
    line: {
      start: (first, rival) => (first ? 'The match begins. You move first.' : `The match begins. ${rival} moves first.`),
      walk: (mine, who, move) => (mine
        ? { fwd: 'You step forward.', back: 'You step back.', hop: 'You hop two spots forward.' }[move as 'fwd' | 'back' | 'hop']
        : `${who} ${{ fwd: 'steps forward', back: 'steps back', hop: 'hops two spots forward' }[move as 'fwd' | 'back' | 'hop']}.`),
      rest: (mine, who, gain) => (mine ? `You catch your breath: +${gain} breath.` : `${who} catches its breath.`),
      brace: (mine, who, gain) => (mine ? `You brace: +${gain} balance, and the next nudge on you is halved.` : `${who} braces: your next nudge is halved.`),
      cheer: (mine, who, ok) => (mine
        ? (ok ? 'The crowd cheers for you! Your next nudge has +20%, and the rival is flustered.' : 'You cheered, but the crowd was looking the other way.')
        : (ok ? `${who} cheers: its next nudge has +20%, and you are flustered.` : `${who} cheers, but the crowd was looking the other way.`)),
      nudge: ({ mine, who, move, ok, force, shift, blocked, slip }) => {
        if (!ok) return mine ? `${move}: missed.${slip > 0 ? ` You stumbled: −${slip} balance.` : ''}` : `${who} misses${move && ` (${move})`}.${slip > 0 ? ' It stumbles by itself.' : ''}`;
        const moved = shift > 0 ? ` and goes ${enSteps(shift)} back` : '';
        const movedYou = shift > 0 ? ` and go ${enSteps(shift)} back` : '';
        const pad = blocked ? ' The brace halved the nudge.' : '';
        return mine ? `${move}: it worked! ${who} loses ${force} balance${moved}.${pad}` : `${who} lands ${move ? `a move (${move})` : 'it'}: you lose ${force} balance${movedYou}.${pad}`;
      },
      out: (won, who, cause) => (cause === 'pond'
        ? (won ? `Splash! ${who} is in the pond and comes up laughing, a lily pad on its head.` : 'Splash! You are in the pond. You come up laughing, a lily pad on your head.')
        : (won ? `${who} is tired out: it sits down and waves the white flag.` : 'You are tired out: you sit down and wave the white flag.')),
      soon: (left) => (left <= 1 ? 'Your last turn! Then the whistle: whoever stands farther forward wins.' : `${enCount(left, 'turn', 'turns')} left before the referee's whistle. Whoever stands farther forward wins.`),
      refCall: (won, who, by) => `Final whistle! ${by === 'ground' ? (won ? `You stand farther forward than ${who}` : `${who} stands farther forward`) : by === 'balance' ? `You stand level, but ${won ? 'you have' : `${who} has`} more balance` : 'Level in every way'}`
        + (won ? `: ${by === 'tie' ? 'the referee gives your champion the match' : 'the match is yours'}, with one star. Well played!` : ' and takes the match. You held on to the very end!'),
      sig: (sig, about) => `${sig}: ${about}.`,
      wobbly: 'You are wobbling! Brace to steady yourself.',
      yourTurn: 'It is your turn.',
    },
    call: { hit: 'It worked!', miss: 'Missed!', splash: 'Splash!', flag: 'White flag!', wobbly: 'Wobbling!', blocked: 'Braced!', level: (n) => `Level ${n}!`, cheer: 'Hooray!', soon: (left) => (left <= 1 ? 'Last turn!' : `${left} turns left!`), whistle: 'Final whistle!' },
    lost: {
      pond: { title: 'Splash! Into the pond', hint: 'Brace when your balance nears a third, and close to the end of the log be the first to push.' },
      flag: { title: 'You waved the white flag', hint: 'When you wobble, keep at least 4 breath: rest or brace in good time.' },
      call: { title: 'Final whistle: your rival stood better', hint: 'When the turns run out, whoever stands farther forward on the log wins, then whoever has more balance. Push your rival back and give no ground near the end.' },
    },
    lostMore: { support: (pct, lent) => `Next time the crowd is behind you (+${pct}% on every chance)${lent ? ' and lends you strength' : ''}.`, camp: (n) => (n > 0 ? `You have ${enCount(n, 'point', 'points')} to place in the camp, to grow stronger.` : 'In the camp you can get better gear.') },
    wonSay: (coins, xp) => `You won ${enCount(coins, 'coin', 'coins')} and ${xp} experience.`,
    levelSay: (level, points) => `Your champion reached level ${level}: you have ${enCount(points, 'point', 'points')} to place in the camp.`,
    stats: { ...shell.en.stats, coins: 'Coins' },
    boardLabel: (p) => `The Tournament${p.paused ? ', paused' : ''}. The log has 9 spots. `
      + (p.how === 'call' ? `The referee has ended the match: ${p.out === 'rival' ? 'you won' : `${p.name} won`}. You are on spot ${p.me}, ${p.name} on spot ${p.rival}. `
        : p.out === 'you' ? (p.how === 'pond' ? `You are in the pond, ${p.name} is on spot ${p.rival}. ` : `You have waved the white flag, ${p.name} is on spot ${p.rival}. `)
          : p.out === 'rival' ? (p.how === 'pond' ? `You are on spot ${p.me}, ${p.name} is in the pond. ` : `You are on spot ${p.me}, ${p.name} has waved the white flag. `)
            : `Turn ${Math.min(p.turns + 1, p.limit)} of ${p.limit}. You are on spot ${p.me}, ${p.name} on spot ${p.rival}. `)
      + `You: balance ${p.bal} of ${p.maxBal}, breath ${p.breath} of ${p.maxBreath}. ${p.name}: balance ${p.rBal} of ${p.rMaxBal}, breath ${p.rBreath} of ${p.rMaxBreath}.`
      + (p.own ?? '') + (p.turn === 'you' ? ' It is your turn.' : p.turn === 'rival' ? ` ${p.name} is moving.` : ''),
  },
};
