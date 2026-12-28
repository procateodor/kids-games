import { appSound } from '@/platform/audio/appSound';
import { useContext, useDeferredValue, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, RotateCcw, Snail, X } from 'lucide-react';
import { BoltIcon, Button, Card, Character, Confetti, HeartIcon, LevelCompleteCard, StarIcon, TrophyIcon, cn, formatCount } from '@poiana/ui';
import { CARD, Count, KEY, KEY_ROW, Panel, TITLE, useFocusOnMount, type ResultEndlessProps, type ResultLostProps, type ResultWonProps } from './Overlays';
import { askAgain, tellAgain } from './again';
import { useAid } from './friend/Aid';
import { LOOK, type PowerLook } from './powerLook';
import { SHELL_STRINGS } from './strings';
import { BackToPath, CalmPace, EarnedXp, GoalSoFar, HeartHint, HeartWon, HeartsLeft, LastHeart, NextHelp, RivalPassed } from './help';
import { whole } from './whole';

/** The confetti is thrown once the panel has been painted, so a slow device shows the panel sooner. */
const useThrown = (thrown: boolean) => useDeferredValue(thrown, false);

/** How long a result's number takes to run up. */
const RISE_MS = 550;

/** A score that runs up to where the run brought it, `after` ms from the panel's coming; short for the eye and whole for a screen reader, as `Count`. */
function Rising({ n, after, still }: { n: number; after: number; still: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  // (before the first paint: the whole number stood there for a frame or two, then fell to nothing and ran up)
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || still || n < 10) return;
    el.textContent = formatCount(0);
    let raf = 0;
    let from = 0;
    const step = (now: number) => {
      from ||= now + after;
      const left = 1 - Math.min(1, Math.max(0, now - from) / RISE_MS);
      el.textContent = formatCount(Math.round(n * (1 - left ** 3)));
      if (left) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); el.textContent = formatCount(n); };
  }, [n, after, still]);
  return <><span ref={ref} aria-hidden>{formatCount(n)}</span><span className="sr-only">{n}</span></>;
}

/** The tiles of a result's numbers: side by side, and one under another where enlarged text needs the width. */
const STATS = 'grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,--spacing(19)),1fr))] gap-3';

/**
 * One number of a result: its name on a band over the value, as the tiles of a level won, in the quiet form of the same
 * colours (a plain grey tile beside those read as a reproach, D-269).
 */
function Stat({ label, value, icon, look }: { label: string; value: ReactNode; icon?: ReactNode; look: PowerLook }) {
  return (
    <div className={cn('@container overflow-hidden rounded-2xl border-2 border-current/35 bg-card [@media(max-height:340px)]:flex [@media(max-height:340px)]:items-stretch', look.text)}>
      <dt className={cn('px-1 py-1 text-caption font-black tracking-[0.06em] uppercase max-sm:py-0.5 short:py-0.5 max-[379px]:tracking-normal [@media(max-height:340px)]:grid [@media(max-height:340px)]:place-items-center [@media(max-height:340px)]:px-2', look.soft)}>{label}</dt>
      <dd className="flex grow items-center justify-center gap-1.5 px-2 py-2 text-h2 font-black text-heading @max-[6rem]:gap-1 @max-[6rem]:px-1 tabular-nums max-sm:py-1 max-sm:text-h3 short:py-1 short:text-h3 [&_svg]:size-6 [&_svg]:shrink-0 max-sm:[&_svg]:size-5">{icon}{value}</dd>
    </div>
  );
}

/** The line of the day's goal under a result's numbers; a phone on its side at its lowest has no room for it. */
const GOAL = 'w-full sm:-my-2.5 short:my-0 dense:hidden [@media(max-height:340px)]:hidden';

/** The line of a rival passed: their face, then the words. */
const RIVAL = 'flex items-center justify-center gap-2 text-foreground short:text-small [&_svg]:size-7 [&_svg]:shrink-0 short:[&_svg]:size-6';

/** The card's stars are heard as each sits down (`every`: seconds from one to the next); with motion off they are there at once, and one is heard. */
function useStars(n: number, every: number, still: boolean) {
  useEffect(() => {
    if (still) { if (n) appSound().star(n); return; }
    for (let i = 0; i < n; i++) appSound().star(i + 1, 0.15 + i * every);
  }, [n, every, still]);
}

/** A level won: the library's level-complete card (stars, the score, the XP and one number of the game's own). */
export function Won({ t, title, news, boss = false, stars, rules, kept, score, xp, ms, extra, still, hasNext, onNext, onRetry }: ResultWonProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const celebrate = useThrown(!still);
  useStars(stars, 0.18, still);
  const earned = useContext(EarnedXp) ?? xp;
  const goal = useContext(GoalSoFar);
  // the first star missed, by its rule: in the start panel's words, so a child need not remember them
  const at = kept ? kept.indexOf(false) + 1 : 0;
  const missed = at > 0 ? rules?.[at] : undefined;
  // a star of time missed: how long the child took stands beside what it asks (rounded up, so it never reads as kept)
  const slow = !news && !!ms && !!missed && missed === t.starTime(Number(/\d+/.exec(missed)?.[0]));
  const third = slow ? { label: t.stats.time, value: `${Math.ceil(ms / 1000)} s`, tone: 'green' as const } : extra;
  // one good line at most: what the run won for the child to keep (it comes with a `key`: a sticker, an achievement), else the game's own news, else a rival passed
  const rival = useContext(RivalPassed);
  const good = news && !(rival as { key?: unknown } | null)?.key ? <b className="block text-foreground short:text-small">{news}</b>
    : rival && <b data-rival-passed="" className={RIVAL}>{rival}</b>;
  const leave = useContext(BackToPath);
  const told = `${title}${news ? `. ${news}` : ''}`;
  useEffect(() => { box.current?.querySelector('button')?.focus({ preventScroll: true }); }, []);
  return (
    <Panel labelledBy={missed ? `${id} ${id}star` : id} sudden="result">
      <Card ref={box} data-run="" padding="lg" className={cn('relative', CARD)}>
        <span id={id} className="sr-only">{boss ? t.wonBoss : t.won} {told}{missed && !/[.!?…]$/.test(told) && '.'}</span>
        <LevelCompleteCard
          title={boss ? t.wonBoss : t.won}
          subtitle={good || missed ? (
            <>
              {/* (beside good news on a phone on its side there is no room for the name: the bar over the board has it) */}
              {good ? <span className="short:hidden dense:hidden">{title}</span> : title}
              {good}
              {missed && (
                <span id={`${id}star`} className="mt-1 flex items-start justify-center gap-1.5 text-small font-bold">
                  <span aria-hidden className="flex h-[1lh] shrink-0 items-center"><StarIcon empty className="size-5" /></span>
                  <span className="min-w-0 text-left"><span className="sr-only">{t.starToWin}</span>{' '}{missed}</span>
                </span>
              )}
            </>
          ) : title}
          art={<Character who="tup" pose={boss || stars > 2 ? 'celebrate' : 'cheer'} size={104} motion={!still} className={FRIEND} />}
          stars={stars}
          starsLabel={t.starsOf}
          celebrate={celebrate}
          // (enlarged text: the title, the stars and the tiles keep to the card instead of running out past it; and with a
          // line of news and a star's rule under the name it still fits a small phone without a scroll: the rows close up
          // there, and on the smallest and on a phone on its side the title, the keys and the stars are smaller too)
          className={cn('grid-cols-[minmax(0,1fr)] max-sm:gap-3 short:gap-2 dense:gap-2 dense:[&_[role=img]_svg]:size-10! dense:[&_button]:text-button! short:[&_h2]:text-h2 [@media(max-width:639.98px)_and_(max-height:600px)]:[&_button]:min-h-[48px] short:[&_[role=img]_svg]:size-9 short:[&_[role=img]>span:nth-child(2)_svg]:size-12 [&_h2]:text-[length:min(var(--text-display),12vw)]', '[&_[role=img]]:max-w-full [&_[role=img]>span]:min-w-0 [&_[role=img]_svg]:max-w-full', '[&_.grid-cols-3]:grid-cols-[repeat(auto-fit,minmax(min(100%,--spacing(19)),1fr))]', '[&_button]:h-auto [&_button]:min-h-[56px] [&_button]:py-1 [&_button]:leading-tight [&_button]:whitespace-normal short:[&_button]:min-h-[48px] short:[&_button]:px-3')}
          stats={[
            { label: t.stats.score, value: <Rising n={score} after={700} still={still} />, tone: 'gold' },
            { label: t.stats.xp, value: <>+<Count n={earned} /></>, icon: <BoltIcon />, tone: 'purple' },
            ...(third ? [third] : []),
          ]}
          // (it stands where there is room: beside good news and a star's rule both, not on a phone's height; nor on a low
          // phone beside one of them under a challenge's title, which takes two lines there: the second key was cut in half)
          after={goal && <div className={cn(GOAL, good && missed ? '[@media(max-height:760px)]:hidden' : boss && (good || missed) && '[@media(max-height:660px)]:hidden')}>{goal}</div>}
          onContinue={onNext}
          continueLabel={hasNext ? t.next : t.backToMap}
          onReplay={onRetry}
          replayLabel={t.playAgain}
        />
        {/* the way back to the path, to see the star land there or to stop: the card had none, and the bar's own lies
            under it. Last in the tab order: the focus and Enter stay with the next level. (With none left the main key leads there) */}
        {leave && hasNext && (
          <Button variant="ghost" size="icon" aria-label={t.backToMap} title={t.backToMap} data-back-to-path="" onClick={leave}
            className="absolute top-1 right-1 size-11 min-h-11! text-muted-foreground hover:text-heading"><X aria-hidden /></Button>
        )}
      </Card>
    </Panel>
  );
}

/**
 * The friend over a result: beside enough room for the rest of the card, and with room over their ears for the hop of joy
 * (the card's box scrolls, so it cuts what goes past its top).
 */
const FRIEND = '-mb-4 max-sm:mt-1 max-sm:size-20 short:hidden dense:hidden [@media(max-height:600px)]:hidden';

/** A star of an endless run's card: the middle one is larger. */
const STAR = (i: number) => cn('max-w-full', i === 1 ? 'size-16 max-sm:size-14 short:size-12' : 'size-12 max-sm:size-10 short:size-9');

/** An endless run over: the friend, the three stars landing one by one, the score beside the record and the XP (the friend stays out under 560 px tall, as for a level lost). */
export function Endless({ t, subtitle, why, stars, score, xp, newBest, best, who = 'tup', still, onRetry, onExit }: ResultEndlessProps) {
  const id = useId();
  const again = useFocusOnMount<HTMLButtonElement>();
  const earned = useContext(EarnedXp) ?? xp;
  const goal = useContext(GoalSoFar);
  const heart = useContext(HeartWon);
  // (one good line at most: a heart first, else how one comes back, else a rival passed)
  const passed = useContext(RivalPassed);
  const hint = useContext(HeartHint);
  const rival = !heart && !hint && passed;
  const celebrate = useThrown(newBest && !still);
  useStars(stars, 0.15, still);
  const calm = useContext(CalmPace);
  return (
    <Panel labelledBy={id} describedBy={`${id}why ${id}good ${id}stats`} sudden="result">
      <Card data-run="" padding="lg" className={cn('relative grid justify-items-center gap-4 text-center max-sm:gap-3 short:gap-2', CARD)}>
        {celebrate && <Confetti fire={1} className="top-16 bottom-auto h-0" />}
        <Character who={who} pose={newBest ? 'celebrate' : stars > 0 ? 'cheer' : 'wave'} size={96} motion={!still} className="-mb-3 max-sm:mt-1 max-sm:size-20 short:hidden [@media(max-height:560px)]:hidden" />
        <div className="flex max-w-full items-end gap-2" role="img" aria-label={t.starsOf(stars)}>
          {[0, 1, 2].map((i) => (
            // (the three places stand there from the start and the stars won land in them: a grey one sprang up with the same feast as a gold one)
            <span key={i} className={cn('grid min-w-0 *:col-start-1 *:row-start-1', i === 1 && '-translate-y-2')}>
              <StarIcon empty className={STAR(i)} />
              {i < stars && (
                <motion.span initial={still ? false : { scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }}
                  transition={still ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 17, delay: 0.15 + i * 0.15 }}>
                  <StarIcon className={STAR(i)} />
                </motion.span>
              )}
            </span>
          ))}
        </div>
        <div className="grid gap-1">
          <h2 id={id} className={cn('text-display font-black [overflow-wrap:anywhere] max-sm:text-[length:min(var(--text-h1),12vw)] max-sm:leading-[1.15] short:text-h2', newBest ? 'text-gold-600 dark:text-gold-500' : 'text-heading')}>
            {newBest ? t.newBest : t.endlessOver}
          </h2>
          {why && <p id={`${id}why`} className="text-body font-extrabold text-heading short:text-small">{why}</p>}
          {/* (beside anything else to tell, a phone on its side or a very small one has no room for the mode: the bar over the board has it) */}
          {subtitle && <p className={cn('text-small font-extrabold tracking-[0.06em] text-muted-foreground uppercase', (why || heart || hint || rival) && 'short:hidden [@media(max-height:600px)]:hidden')}>{subtitle}</p>}
          {heart && <p id={`${id}good`} className="flex items-center justify-center gap-2 text-body font-extrabold text-heading short:text-small [&_svg]:size-6 [&_svg]:shrink-0"><HeartIcon aria-hidden />{t.heartWon}</p>}
          {!heart && hint && <p id={`${id}good`} data-heart-hint="" className="text-body text-balance text-muted-foreground short:text-small [&_svg]:mr-1.5 [&_svg]:inline [&_svg]:size-6"><HeartIcon aria-hidden />{hint}</p>}
          {rival && <p id={`${id}good`} data-rival-passed="" className={cn('text-body font-extrabold', RIVAL)}>{rival}</p>}
        </div>
        <dl id={`${id}stats`} className={STATS}>
          <Stat label={t.stats.score} value={<Rising n={score} after={200} still={still} />} look={LOOK.gold} />
          {/* (a new record is the score itself: the same number stood there twice) */}
          {/* (nor is its cup drawn where the tile has no room for it: „12,5 K” was cut at both ends on a small phone) */}
          {!newBest && <Stat label={t.stats.best} value={<Count n={Math.max(best, score)} />} icon={<TrophyIcon className="@max-[5.5rem]:hidden [@media(max-height:340px)]:hidden" />} look={LOOK.gold} />}
          <Stat label={t.stats.xp} value={<>+<Count n={earned} /></>} icon={<BoltIcon />} look={LOOK.purple} />
        </dl>
        {goal && <div className={cn(GOAL, why && (heart || hint || rival) && '[@media(max-height:760px)]:hidden')}>{goal}</div>}
        <div data-keys="" className={KEY_ROW}>
          <Button ref={again} size="lg" className={KEY} leading={<RotateCcw aria-hidden />} onClick={onRetry}>{t.playAgain}</Button>
          {/* (a snail says it to a child who cannot read yet; the focus and Enter stay with playing again) */}
          {calm && <Button size="lg" variant="quiet" data-calm-pace="" className={cn(KEY, '[&_svg]:size-8!')} leading={<Snail aria-hidden />} onClick={calm}>{t.calmer}</Button>}
          <Button size="lg" variant="quiet" className={KEY} data-leaves="" onClick={onExit}>{t.exit}</Button>
        </div>
      </Card>
    </Panel>
  );
}

// (the other tellings come with the cards, as the game loads: a file that has gone after a release reloads the page, and not
// over a card then)
if (typeof document !== 'undefined') void askAgain(document.documentElement.lang === 'en' ? 'en' : 'ro');

/**
 * A level lost: the friend takes it to heart for a moment; the cause keeps its small sign beside the words. The friend
 * stays out on a screen under 560 px tall, as on a phone on its side (D-176: at 150 % zoom on a laptop, 853 × 533, the
 * panel scrolled by 25 px for it).
 */
export function Lost({ t, title, heading, icon, hint, tell, advice = hint, who = 'tup', pose = 'sad', score, goal, still, more, onRetry, onExit }: ResultLostProps) {
  const id = useId();
  // the same loss again is told in other words (kit/again.ts), the same for as long as the card is up
  const locale = t.easier === SHELL_STRINGS.en.easier ? 'en' : 'ro';
  const [told] = useState(() => (tell ? tellAgain(tell, locale) : null));
  useEffect(() => { if (tell) void askAgain(locale); }, [tell, locale]);
  const retry = useFocusOnMount<HTMLButtonElement>();
  const helped = useContext(NextHelp);
  const hearts = useContext(HeartsLeft);
  // „Mai încearcă” with the last heart gone opened the screen that says there are none: the key said one thing and did another
  const last = useContext(LastHeart);
  // (nor is help promised for a next time that cannot be now)
  const help = last ? 0 : helped;
  // a level lost again: the friend shows the place, and from the fourth loss on there are ways on (D-274)
  const line = told?.[1] ? hint.replace(advice, told[1]) : hint;
  const aid = useAid({ advice: line, told: `${(told?.[0] ?? heading).replace(/[^.!?…]$/, '$&.')} ${line}`, locale, still, full: !!more, onRetry });
  if (aid.showing) return aid.showing;
  return (
    <Panel labelledBy={id} describedBy={`${id}level ${id}hint ${id}help`} sudden="result">
      <Card data-run="" padding="lg" className={cn('grid justify-items-center gap-4 text-center max-sm:gap-3 short:gap-3 [@media(max-height:340px)]:gap-2', CARD)}>
        <Character who={who} pose={pose} size={104} motion={!still} className={cn('-my-2 max-sm:size-20 short:hidden [@media(max-height:560px)]:hidden', (more || help > 0) && '[@media(max-height:600px)]:hidden', aid.keys && '[@media(max-height:760px)]:hidden')} />
        <div className="grid gap-1">
          {/* (the sign goes with the first word: beside a heading of two lines it stood at the card's edge, far from it) */}
          <h2 id={id} className={cn(TITLE, '[&_svg]:mr-2 [&_svg]:inline [&_svg]:size-8 [&_svg]:align-[-0.2em] [&_svg]:text-danger-text max-sm:[&_svg]:size-7')}>{icon}{told?.[0] ?? heading}</h2>
          <div id={`${id}level`} className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <p data-level-name="" className="text-small font-extrabold tracking-[0.06em] text-muted-foreground uppercase [@media(max-height:340px)]:sr-only">{title}</p>
            {hearts}
          </div>
          <p id={`${id}hint`} className="text-body text-muted-foreground max-sm:text-small short:text-small">{whole(line)}</p>
          {help > 0 && <p id={`${id}help`} className="text-body font-extrabold text-success-text max-sm:text-small short:text-small">{t.easier.next}</p>}
        </div>
        {aid.picture}
        {/* (with the place under it, a small screen keeps its room for that: the numbers have been told twice. With the ways on
            there they are left out everywhere: „Scor 0” beside five things to choose from helps nobody) */}
        {!aid.keys && <dl className={cn(STATS, aid.picture && 'short:hidden [@media(max-height:760px)]:hidden')}>
          <Stat label={t.stats.score} value={<Count n={score} />} look={LOOK.gold} />
          {goal && <Stat label={goal.label} value={`${goal.value}/${goal.max}`} look={LOOK.green} />}
        </dl>}
        <div data-keys="" className={KEY_ROW}>
          <Button ref={retry} size="lg" className={KEY} leading={last ? undefined : <RotateCcw aria-hidden />} trailing={last ? <ArrowRight aria-hidden /> : undefined} onClick={onRetry}>{last ? t.goOn : t.retry}</Button>
          {aid.keys}
          {more && <Button size="lg" variant="quiet" className={KEY} leading={more.leading} onClick={more.onPress}>{more.label}</Button>}
          <Button size="lg" variant="quiet" className={KEY} data-leaves="" onClick={onExit}>{t.backToMap}</Button>
        </div>
      </Card>
    </Panel>
  );
}
