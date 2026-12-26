import { useDeferredValue, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Check, ChevronDown, Scissors, X } from 'lucide-react';
import { Button, Character, cn, type CharacterId, type Pose } from '@poiana/ui';
import { KEY, MORE, useMoreBelow } from '../../kit/Overlays';
import { SayAgain } from '@/platform/audio/SayAgain';
import type { Voice } from '../../kit/voice';
import { useShortScreen } from '../../kit/screen';
import { asksGold, canUse, current, missed, multiplier, thinking } from '../engine/game';
import type { GameState, Lifeline, Question } from '../engine/types';
import type { LookId } from '../looks';
import { LETTERS, WHO, type QuizStrings } from '../strings';
import { Audience, Burst } from './Audience';
import { Picture } from './Picture';

/**
 * The quiz's table (D-196), in the page's own elements: real text and real buttons, so a screen reader, a keyboard, a
 * finger and a mouse all meet the same thing. It is drawn from the round's state as it stands; it keeps nothing of
 * its own.
 *
 * Upright, its parts stand one under another: the row of dots, the question's card with the host, the four answers
 * (each the whole width, at least 64 px tall), then the helps, or what the answer was and the key that goes on. On a
 * phone held sideways the question is on the left and the answers on the right; from a tablet's width up the answers
 * stand two by two. Whatever does not fit scrolls.
 *
 * A wrong answer is never shamed: the right one is marked (its colour and a tick), the one picked gets a small cross
 * and a warm colour, and the words are „Aproape!” and then the fact.
 */

/** The look of the cards: the question's card, and an answer nobody has touched yet. */
const CARD: Record<LookId, { card: string; answer: string; badge: string }> = {
  paper: {
    card: 'slab-border bg-card text-heading',
    answer: 'slab-border bg-card text-heading hover:bg-muted',
    badge: 'bg-muted text-heading',
  },
  chalk: {
    card: 'border-2 border-b-4 border-[#8A5A2B] bg-[#24523B] text-white',
    answer: 'border-2 border-b-4 border-[#8A5A2B] bg-[#2C6247] text-white hover:bg-[#347253]',
    badge: 'bg-white/20 text-white',
  },
  sky: {
    card: 'border-2 border-b-4 border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-600 dark:bg-[#12324A] dark:text-white',
    answer: 'border-2 border-b-4 border-blue-300 bg-white text-blue-800 hover:bg-blue-50 dark:border-blue-600 dark:bg-[#173D5A] dark:text-white dark:hover:bg-[#1C4A6E]',
    badge: 'bg-blue-100 text-blue-800 dark:bg-white/15 dark:text-white',
  },
  gold: {
    card: 'border-2 border-b-4 border-gold-500 bg-card text-heading',
    answer: 'border-2 border-b-4 border-gold-500 bg-card text-heading hover:bg-muted',
    badge: 'bg-gold-200 text-gold-800',
  },
};

/** A four-pointed spark: the sign of right answers in a row (no flame anywhere). */
export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn('block', className)}>
      <path d="M12 1.5c1.6 6.6 3.9 8.9 10.5 10.5-6.6 1.6-8.9 3.9-10.5 10.5C10.4 15.9 8.1 13.6 1.5 12 8.1 10.4 10.4 8.1 12 1.5Z" fill="currentColor" />
    </svg>
  );
}

/** The gold look's small stars in the card's corners. */
function GoldStars() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 text-gold-500">
      <Spark className="absolute top-1.5 right-2 size-4" />
      <Spark className="absolute top-5 right-6 size-2.5" />
      <Spark className="absolute bottom-1.5 left-2 size-3" />
    </span>
  );
}

/** The round as a row of dots: answered right (filled, with a tick), answered otherwise (a ring), now (a blue ring), still to come. */
function Dots({ s, t }: { s: GameState; t: QuizStrings }) {
  const total = s.cfg.questions.length;
  return (
    <div role="img" aria-label={t.dots(Math.min(s.index + 1, total), total, s.right)} data-dots className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 slim:gap-1">
      {s.cfg.questions.map((q, i) => {
        const done = i < s.picks.length;
        const right = done && s.picks[i] === q.right;
        const now = !done && i === s.index && s.phase !== 'review';
        return (
          <span key={i} data-dot={right ? 'right' : done ? 'missed' : now ? 'now' : 'todo'}
            className={cn('grid size-4 shrink-0 place-items-center rounded-full border-2 sm:size-5 slim:size-3 [@media(min-width:700px)_and_(min-height:900px)]:size-7',
              right ? 'animate-settle border-green-600 bg-green-500 text-white'
                : done ? 'border-orange-500 bg-transparent'
                  : now ? 'border-blue-500 bg-info-soft' : 'border-border-strong bg-muted')}>
            {right && <Check aria-hidden strokeWidth={4} className="size-2.5 sm:size-3 [@media(min-width:700px)_and_(min-height:900px)]:size-4" />}
            {done && !right && <span className="size-1.5 rounded-full bg-orange-500" />}
          </span>
        );
      })}
    </div>
  );
}

/** A spark in hand (one more choice): the spark in a ring of rays, beside the row that gave it. */
function Held({ t }: { t: QuizStrings }) {
  return (
    <span data-spark title={t.spark.held} className="relative grid size-7 shrink-0 animate-settle place-items-center rounded-full border-2 border-dashed border-purple-500 bg-super-soft text-super-text">
      <Spark className="size-4" />
      <span className="sr-only">{t.spark.held}</span>
    </span>
  );
}

function Sparks({ s, t }: { s: GameState; t: QuizStrings }) {
  const on = s.streak > 0;
  return (
    <span data-sparks={s.streak} className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-extrabold tabular-nums',
      on ? 'bg-warning-soft text-warning-text' : 'bg-muted text-muted-foreground')}>
      <Spark className="size-4" />
      <span aria-hidden>{s.streak}{s.streak >= 2 ? ` · ×${multiplier(s.streak)}` : ''}</span>
      <span className="sr-only">{t.sparks(s.streak)}</span>
    </span>
  );
}

interface AnswerProps {
  i: number;
  q: Question;
  s: GameState;
  t: QuizStrings;
  look: LookId;
  /** All four are short: two by two on the narrowest phones, their keys a little tighter so a word of eight letters is not broken. */
  brief: boolean;
  /** The friend who gives the hint: its name for the words, itself for the mark on the answer it points to. */
  friend: string;
  who: CharacterId;
  still: boolean;
  onPick(i: number): void;
}

function Answer({ i, q, s, t, look, brief, friend, who, still, onPick }: AnswerProps) {
  const shown = s.phase !== 'ask';
  const right = shown && i === q.right;
  const yours = shown && i === s.picked && !right;
  const out = !!s.hidden[i];
  // the friend's pick is made when asked, and shown only once the thinking is done
  const hinted = !shown && s.hintIn === 0 && s.hint === i;
  const letter = LETTERS[i]!;
  const style = CARD[look];
  return (
    <button type="button" data-nav data-answer={i} data-state={right ? 'right' : yours ? 'yours' : out ? 'out' : hinted ? 'hinted' : 'plain'}
      disabled={shown || out} aria-keyshortcuts={`${i + 1} ${letter}`} onClick={() => onPick(i)}
      // the answers come one after another, quickly; each can be pressed from the first moment
      style={shown ? undefined : { animationDelay: `${i * 45}ms` }}
      className={cn('relative flex min-h-16 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-base leading-snug font-bold transition-[color,background-color,border-color,translate] active:not-disabled:translate-y-0.5 short:gap-2 short:px-2', brief && 'max-[359px]:gap-2 max-[359px]:px-2', BIG.key,
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring', RING,
        !shown && 'animate-rise',
        right ? 'z-1 border-2 border-b-4 border-green-600 bg-success-soft text-success-text'
          : yours ? 'border-2 border-b-4 border-orange-500 bg-warning-soft text-warning-text'
            : cn(style.answer, (shown || out) && '[&>*]:opacity-50', out && 'line-through', hinted && 'outline-3 outline-offset-2 outline-purple-500 outline-dashed'))}>
      <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-xl text-base font-extrabold short:size-7 short:rounded-lg short:text-sm', 'relative', brief && 'max-[359px]:size-7 max-[359px]:rounded-lg max-[359px]:text-sm', BIG.badge, right && 'animate-settle',
        right ? 'bg-green-500 text-white' : yours ? 'bg-orange-500 text-white' : style.badge)}>
        {right ? <Check strokeWidth={3.5} className="size-5" /> : yours ? <X strokeWidth={3.5} className="size-5" /> : letter}
        {right && s.picked === i && <Burst still={still} />}
      </span>
      <span className="min-w-0 flex-1 break-words">
        <span className="sr-only">{letter}. </span>
        {q.options[i]}
        {(right || yours || out || hinted) && (
          <span className="sr-only"> ({right ? t.mark.right : yours ? t.mark.yours : out ? t.mark.out : t.mark.hinted(friend)})</span>
        )}
      </span>
      {/* the friend stands on the answer it points to: a mark that is not a colour, and stays under the focus ring */}
      {hinted && (
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-super-soft short:size-7">
          <Character who={who} pose="point" size={26} motion={false} shadow={false} />
        </span>
      )}
    </button>
  );
}

/** A help's key: its sign, its name, and whether it was used. */
function Help({ which, s, t, icon, onUse }: { which: Lifeline; s: GameState; t: QuizStrings; icon: ReactNode; onUse(which: Lifeline): void }) {
  const left = s.left.includes(which);
  return (
    <button type="button" data-nav data-help={which} disabled={!canUse(s, which) || thinking(s)} title={t.help[which].about}
      aria-keyshortcuts={which === 'half' ? '5' : '6'} onClick={() => onUse(which)}
      className={cn('flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-sm leading-tight font-bold slab-border bg-card text-heading transition-colors hover:bg-muted', '[@media(min-width:700px)_and_(min-height:900px)]:min-h-18 [@media(min-width:700px)_and_(min-height:900px)]:text-xl',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 disabled:hover:bg-card', RING)}>
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-super-soft text-super-text">{icon}</span>
      <span className="min-w-0 flex-1">
        {t.help[which].name}
        {!left && <span className="block text-xs font-semibold text-muted-foreground">{t.used}</span>}
      </span>
    </button>
  );
}

export interface BoardProps {
  s: GameState;
  t: QuizStrings;
  look: LookId;
  host: CharacterId;
  /** What reads aloud, where it can, and the question with its answers in its words. */
  voice: Voice;
  aloud: string;
  friend: CharacterId;
  /** Reduced motion: the friends stand still. */
  still: boolean;
  /** Not being played now (the countdown, a pause, the result): nothing on the table takes a press or the focus. */
  idle: boolean;
  /** The focus is moved with the arrows or a gamepad: the key in focus wears a ring (see `RING`). */
  byKeys: boolean;
  /** A finger or a mouse came down on the table. */
  onPointer(): void;
  /** A friend of the crowd was touched. */
  onPet(): void;
  /** Where the focus goes: the question when a new one comes, the key that goes on once it is answered. */
  questionRef: RefObject<HTMLHeadingElement | null>;
  onwardRef: RefObject<HTMLButtonElement | null>;
  onPick(i: number): void;
  onUse(which: Lifeline): void;
  onNext(): void;
}

/**
 * The ring round the key in focus while the arrows or a gamepad move it. A shadow, not an outline: the app keeps
 * outlines for Tab alone, and a key here may wear the friend's dashed outline at the same time.
 */
const RING = 'group-data-[keys]/table:focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]';
/**
 * On a tablet held upright (and on any screen as large) the table is read from further off and there is room to spare:
 * the words, the friends and the keys are drawn larger, so the page is not a small strip in the middle of an empty one.
 */
const BIG = {
  small: '[@media(min-width:700px)_and_(min-height:900px)]:text-lg',
  key: '[@media(min-width:700px)_and_(min-height:900px)]:min-h-24 [@media(min-width:700px)_and_(min-height:900px)]:text-2xl',
  badge: '[@media(min-width:700px)_and_(min-height:900px)]:size-12 [@media(min-width:700px)_and_(min-height:900px)]:text-xl',
  who: '[@media(min-width:700px)_and_(min-height:900px)]:size-24',
} as const;
const FRAME = 'mx-auto grid min-h-full grid-cols-[minmax(0,1fr)] w-full max-w-3xl content-start gap-3 p-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:content-center sm:gap-4 sm:p-5 sm:pb-5 [@media(min-width:700px)_and_(min-height:900px)]:max-w-4xl [@media(min-width:700px)_and_(min-height:900px)]:gap-6';
/** On a small phone the table scrolls: its lower edge fades, so what goes on below is seen to go on. */
const FADE = '[mask-image:linear-gradient(to_bottom,#000_calc(100%_-_1.5rem),transparent)] sm:[mask-image:none] short:[mask-image:none]';

/**
 * What was new in the round, read once more. Only the lines scroll: the title and the key that goes on stay in sight, on
 * a phone held sideways beside them (with five lines on a tablet the key lay under the edge, and nothing said that there
 * was more). A question about a picture has it here too, small: its words alone („Câte frunze sunt în desen?”) ask nothing.
 */
function Review({ s, t, look, host, still, idle, byKeys, onPointer, questionRef, onwardRef, onNext }: Pick<BoardProps, 's' | 't' | 'look' | 'host' | 'still' | 'idle' | 'byKeys' | 'onPointer' | 'questionRef' | 'onwardRef' | 'onNext'>) {
  const facts = missed(s);
  const lines = useRef<HTMLDivElement>(null);
  useMoreBelow(lines);
  return (
    <div data-board="review" inert={idle} data-keys={byKeys ? '' : undefined} onPointerDownCapture={onPointer} className="group/table absolute inset-0">
      <div className={cn('mx-auto flex h-full w-full max-w-3xl flex-col gap-[min(0.75rem,12px)] p-[12px] pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-center sm:gap-4 sm:p-5 [@media(min-width:700px)_and_(min-height:900px)]:max-w-4xl [@media(min-width:700px)_and_(min-height:900px)]:gap-6',
        'short:grid short:max-w-4xl short:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] short:grid-rows-[minmax(0,1fr)_auto] short:gap-x-4 short:gap-y-2 short:p-2 short:pr-[max(0.5rem,env(safe-area-inset-right))] short:pl-[max(0.5rem,env(safe-area-inset-left))]')}>
        {/* (in high contrast the place behind is black, as the words are: they get a plate) */}
        <div className="flex shrink-0 items-center gap-3 short:self-center [[data-theme=contrast]_&]:rounded-2xl [[data-theme=contrast]_&]:bg-card [[data-theme=contrast]_&]:p-2">
          <Character who={host} pose="talk" size={56} motion={!still} shadow={false} className="shrink-0 max-[19rem]:hidden short:[@media(max-width:36rem)]:hidden" />
          <div className="min-w-0">
            <h2 ref={questionRef} tabIndex={-1} className="text-[length:min(1.25rem,8vmin)] leading-tight font-extrabold text-heading outline-none">{t.review.title}</h2>
            {/* (with the reader's text twice as large on a phone, the lines need the room) */}
            <p className="text-sm font-semibold text-muted-foreground max-[19rem]:sr-only">{t.review.lead(facts.length)}</p>
          </div>
        </div>
        <div className="relative flex min-h-0 flex-col short:col-start-2 short:row-span-2 short:row-start-1 short:self-center short:max-h-full">
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- (what scrolls and holds no key is a stop of Tab's own, to be moved by the arrows) */}
          <div ref={lines} data-facts role="group" aria-label={t.review.title} tabIndex={0} className={cn('peer min-h-0 touch-pan-y overflow-y-auto overscroll-contain rounded-2xl max-[19rem]:rounded-[16px]', MORE)}>
            <ul className="grid gap-2 sm:gap-3">
              {facts.map((q) => (
                <li key={q.key} data-fact className={cn('relative flex items-center justify-between gap-3 rounded-2xl p-3 max-[19rem]:flex-col max-[19rem]:items-stretch max-[19rem]:gap-1 max-[19rem]:rounded-[16px] max-[19rem]:p-[10px]', CARD[look].card)}>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-sm font-semibold opacity-80', BIG.small)}>{q.text}</p>
                    <p className="mt-1 flex items-start gap-2 text-base font-extrabold [@media(min-width:700px)_and_(min-height:900px)]:text-xl">
                      <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-green-500 text-white"><Check strokeWidth={4} className="size-3" /></span>
                      <span><span className="sr-only">{t.review.answer}: </span>{q.options[q.right]}</span>
                    </p>
                    <p className={cn('mt-1 text-sm font-semibold', BIG.small)}>{q.why}</p>
                  </div>
                  {q.picture && <div className="flex w-2/5 max-w-44 shrink-0 justify-center max-[19rem]:w-full max-[19rem]:justify-start"><Picture small picture={q.picture} alt={q.alt ?? ''} /></div>}
                </li>
              ))}
            </ul>
          </div>
          <span aria-hidden data-more-below className="pointer-events-none absolute bottom-1 left-1/2 grid size-[32px] -translate-x-1/2 place-items-center rounded-full bg-card text-heading opacity-0 shadow-[0_2px_8px_rgb(0_0_0/0.25)] transition-opacity duration-150 peer-data-more:opacity-100"><ChevronDown strokeWidth={3} className="size-[20px]" /></span>
        </div>
        <Button ref={onwardRef} data-nav data-onward size="lg" block onClick={onNext} className={cn(KEY, 'shrink-0 max-[19rem]:min-h-[52px] max-[19rem]:py-1 sm:mx-auto sm:w-auto sm:min-w-64 short:col-start-1 short:row-start-2 short:w-full short:min-w-0', RING)}>{asksGold(s) ? t.onward : t.toResult}</Button>
      </div>
    </div>
  );
}

/**
 * A board that has all of itself in view has nothing to scroll, and says so: the browser took a press whose finger
 * slid a little up or down for the start of a scroll, and the answer pressed was not given.
 */
function useStillWhenWhole() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.style.touchAction = el.scrollHeight > el.clientHeight + 1 ? '' : 'none';
  });
  return ref;
}

export function Board({ s, t, voice, aloud, look, host, friend, still, idle, byKeys, onPointer, onPet, questionRef, onwardRef, onPick, onUse, onNext }: BoardProps) {
  const golden = !!s.golden;
  const style = CARD[golden ? 'gold' : look];
  const short = useShortScreen();
  const total = s.cfg.questions.length;
  const friendName = WHO[friend] ?? friend;
  // the friends round the table come once the table is on the screen: START then shows it sooner
  const laid = useDeferredValue(true, false);

  const whole = useStillWhenWhole();
  if (s.phase === 'review') return <Review {...{ s, t, look, host, still, idle, byKeys, onPointer, questionRef, onwardRef, onNext }} />;

  const q = current(s);
  const shown = s.phase === 'shown';
  const right = shown && s.picked === q.right;
  const last = s.index + 1 >= total;
  const wondering = thinking(s);
  // four short answers („15”, „Marți”) stand two by two on the narrowest phones: all of them and the helps in view (D-204)
  const brief = q.options.every((o) => o.length <= 8);
  // the key that goes on: beside what the answer was; on a phone held sideways under the question, where the helps were,
  // so the explanation has the column's whole width
  const onward = (
    <Button ref={onwardRef} data-nav data-onward size="lg" block onClick={onNext} className={cn('h-auto min-h-14 py-1 leading-tight whitespace-normal', short ? 'col-start-1 row-start-2 min-h-12 px-3' : 'sm:w-auto sm:min-w-40', RING)}>
      {golden ? t.toResult : last ? (s.right < total ? t.toFacts : t.toResult) : t.onward}
    </Button>
  );
  const mood = shown ? (right ? 'right' : 'almost') : wondering ? 'wondering' : 'asking';
  const pose: Pose = shown ? (right ? 'cheer' : 'talk') : wondering ? 'point' : 'think';
  return (
    <>
    {laid && <Audience host={host} friend={friend} mood={mood} stage={`${golden ? 'golden' : s.index}:${s.phase}:${s.hint >= 0}`} still={still} onPet={onPet} />}
    <div ref={whole} data-board={s.phase} inert={idle} data-keys={byKeys ? '' : undefined} onPointerDownCapture={onPointer} className={cn('group/table absolute inset-0 touch-pan-y overflow-y-auto overscroll-contain', FADE)}>
      <div data-table className={cn(FRAME, 'short:max-w-none short:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] short:content-center short:items-start short:gap-x-3 short:gap-y-2 short:p-2 short:pr-[max(0.5rem,env(safe-area-inset-right))] short:pl-[max(0.5rem,env(safe-area-inset-left))]')}>
        {/* the row of dots and the question */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3 short:gap-2">
          <div className="flex items-center gap-3">
            <Dots s={s} t={t} />
            {s.spark && <Held t={t} />}
            <Sparks s={s} t={t} />
          </div>
          <div data-card={look} data-golden={golden || undefined} className={cn('relative grid grid-cols-[minmax(0,1fr)] gap-3 rounded-3xl p-3 sm:p-5 short:gap-2 short:p-2.5', style.card)}>
            {(golden || look === 'gold') && <GoldStars />}
            <div className="relative flex items-start gap-3">
              <SayAgain voice={voice} line={aloud || [q.options[q.right], q.why].join('. ')} label={t.sayAgain} className="short:size-9">
                <Character who={host} pose={pose} size={56} motion={!still} shadow={false} className={cn('shrink-0 max-[359px]:hidden', BIG.who, voice.can ? 'short:size-9' : 'short:hidden')} />
              </SayAgain>
              <h2 ref={questionRef} tabIndex={-1} data-question className="min-w-0 flex-1 text-lg leading-snug font-extrabold text-inherit outline-none [overflow-wrap:anywhere] sm:text-2xl short:text-base [@media(min-width:700px)_and_(min-height:900px)]:text-4xl [@media(min-width:700px)_and_(min-height:900px)]:leading-tight">
                <span className={cn('mb-0.5 block text-xs font-bold tracking-wide uppercase opacity-70', !golden && 'dense:sr-only', BIG.small)}>{golden ? t.golden.name : t.questionOf(s.index + 1, total)}</span>
                {q.text}
              </h2>
            </div>
            {q.picture && <Picture picture={q.picture} alt={q.alt ?? ''} className="relative mx-auto" />}
            {golden && !shown && <p className={cn('pl-5 text-sm font-semibold', BIG.small)}>{t.golden.lead}</p>}
          </div>
        </div>

        {/* the answers, and under them the friend's word or what the answer was */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3 short:col-start-2 short:row-span-2 short:row-start-1 short:gap-2">
          <div role="group" aria-label={t.answers} className={cn('grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 sm:gap-3 short:grid-cols-[repeat(auto-fit,minmax(min(100%,max(--spacing(32),calc(50%_-_--spacing(4)))),1fr))] short:gap-2', brief && 'max-[359px]:grid-cols-2')}>
            {/* keyed by the question too: a new question's keys are new ones, with none of the last one's colours fading on them */}
            {q.options.map((_, i) => <Answer key={`${golden ? 'golden' : s.index}:${i}`} i={i} q={q} s={s} t={t} look={golden ? 'gold' : look} brief={brief} friend={friendName} who={friend} still={still} onPick={onPick} />)}
          </div>

          {shown ? (
            <div data-feedback={right ? 'right' : 'almost'} className={cn('grid grid-cols-[minmax(0,1fr)] gap-2 rounded-2xl border-2 p-3 short:p-2', !short && 'sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4',
              right ? 'border-green-500 bg-success-soft text-success-text' : 'border-orange-500 bg-warning-soft text-warning-text')}>
              <div className="min-w-0">
                {/* where there is no room for the friends under the table, one of them is here with the words */}
                <Character who={friend} pose={right ? 'cheer' : 'wave'} expression="happy" size={52} motion={!still} shadow={false} className="float-right -mt-1 ml-2 sm:hidden short:hidden" />
                <p className="flex flex-wrap items-baseline gap-x-2 text-lg leading-tight font-extrabold short:text-base [@media(min-width:700px)_and_(min-height:900px)]:text-3xl">
                  <span>{golden && right ? t.golden.known : right ? t.right : t.almost}</span>
                  {right && <span className={cn('text-sm', BIG.small)}>{t.points(s.gained)}</span>}
                </p>
                {!right && <p className={cn('text-sm font-bold', BIG.small)}>{t.itWas(q.options[q.right]!)}</p>}
                <p className={cn('text-sm font-semibold sm:text-base short:text-sm', '[@media(min-width:700px)_and_(min-height:900px)]:text-xl')}>{q.why}</p>
              </div>
              {!short && onward}
            </div>
          ) : (wondering || s.hint >= 0) && (
            <div data-hint={wondering ? 'thinking' : 'said'} className="flex items-center gap-3 rounded-2xl border-2 border-purple-300 bg-super-soft p-2 text-super-text">
              <Character who={friend} pose={wondering ? 'think' : 'point'} size={44} motion={!still} shadow={false} className="shrink-0" />
              <p className={cn('min-w-0 text-sm leading-tight font-bold', BIG.small)}>
                {wondering ? t.thinks(friendName) : t.hint(friendName, LETTERS[s.hint] ?? '')}
                {!wondering && <span className="block text-xs font-semibold opacity-90">{t.hintHonest}</span>}
              </p>
            </div>
          )}
        </div>

        {short && shown && onward}

        {/* the helps: after the answers for a reader and for Tab; on a phone held sideways, under the question */}
        {!shown && !golden && s.cfg.lifelines.length > 0 && (
          <div role="group" aria-label={t.helpsTitle} className="flex min-w-0 gap-2 short:col-start-1 short:row-start-2 slim:flex-col">
            {s.cfg.lifelines.includes('half') && <Help which="half" s={s} t={t} icon={<Scissors className="size-4" />} onUse={onUse} />}
            {s.cfg.lifelines.includes('friend') && (
              <Help which="friend" s={s} t={t} onUse={onUse}
                icon={<Character who={friend} pose="idle" size={28} motion={false} shadow={false} />} />
            )}
          </div>
        )}
      </div>
    </div>
    </>
  );
}
