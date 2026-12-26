import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Play } from 'lucide-react';
import { Button, FinishIcon, StarIcon, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { GameMeta } from '@/games/registry';
import { GameScene } from '@/screens/Landing/scenes';
import { FROM_PAGE } from '@/screens/Play/left';
import { playNextPath } from '@/screens/Play/next';
import { Buddy } from './Buddy';
import { OutOf } from './Fact';
import type { GameProgress } from './progress';
import { Speaker } from './Speaker';
import { GAMES_STRINGS } from './strings';
import { whole } from './whole';

/** A few seconds of each game as it really is, played by its bot (scripts/record-clips.mjs); one for each language where there is something to read. Only the one shown is fetched. */
const CLIPS = import.meta.glob<string>('./clips/*.avif', { query: '?url', import: 'default', eager: true });

/** The key as the picture points to it with motion off. */
const RING: Keyframe = { outline: '4px solid var(--ring)', outlineOffset: '3px' };

/**
 * The first meeting with a game, in place of a progress that would be all zeros: what one does in it, moving; one key
 * that starts its first level; its friend, who says what it is about (aloud too, when pressed, where the device has a
 * voice). The game's own scene stands there until the picture has come, and stays where it cannot (no network, an old
 * browser). With motion off the picture is a still one.
 *
 * A child who taps the picture means to play what it shows: the friend hops and the key that starts it bounces (with
 * motion off it is ringed for a moment). The level itself is begun by the key alone, never by a tap that was only a look.
 */
export default function Meet({ game, progress, locale, still }: { game: GameMeta; progress: GameProgress; locale: Locale; still: boolean }) {
  const s = GAMES_STRINGS[locale];
  const line = game.tagline[locale];
  const [shown, setShown] = useState(false);
  const frame = useRef<HTMLCanvasElement>(null);
  const play = useRef<HTMLAnchorElement>(null);
  const [taps, setTaps] = useState(0);
  const lead = () => {
    setTaps((n) => n + 1);
    play.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    play.current?.animate?.(still ? [RING, RING] : [{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'scale(0.98)' }, { transform: 'none' }], { duration: still ? 900 : 420, easing: 'ease-out' });
  };
  const src = CLIPS[`./clips/${game.id}.avif`] ?? CLIPS[`./clips/${game.id}.${locale}.avif`];
  const { host, scene, tint } = game.landing;
  const cover = cn('absolute inset-0 size-full object-cover', !still && 'transition-opacity duration-300', !shown && 'opacity-0');
  return (
    <section aria-label={s.meet.watch(game.title[locale])} data-meet={game.id} className="slab-border overflow-hidden rounded-2xl bg-card">
      <div aria-hidden onClick={lead} className={cn('relative cursor-pointer aspect-[8/5] max-h-[max(24dvh,8.5rem)] w-full overflow-hidden sm:max-h-[42dvh]', tint)}>
        <GameScene id={scene} />
        {src && (still
          // (a moving picture cannot be stopped where it stands: its first frame is drawn instead)
          ? <><canvas ref={frame} width={640} height={400} className={cover} />
              <img src={src} alt="" className="absolute size-px opacity-0" onLoad={(e) => { frame.current?.getContext('2d')?.drawImage(e.currentTarget, 0, 0, 640, 400); setShown(true); }} /></>
          : <img src={src} alt="" decoding="async" data-clip="" onLoad={() => setShown(true)} className={cover} />)}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-4 sm:px-5">
        <Button asChild size="lg" className="w-full max-[19rem]:px-2 sm:w-auto sm:justify-self-center sm:px-14">
          <Link ref={play} to={playNextPath(game.slug)} state={FROM_PAGE} data-pad-start="" aria-label={`${s.meet.play} ${game.title[locale]}`}><Play aria-hidden className="fill-current" />{s.meet.play}</Link>
        </Button>
        <div className="flex items-center gap-3 max-[19rem]:flex-col max-[19rem]:items-start">
          <span className="w-18 shrink-0"><Speaker line={line} label={s.meadow.say} locale={locale}><Buddy who={host.who} pose={host.pose} size={72} still={still} hops={taps} className="-my-1" /></Speaker></span>
          <div className="grid max-w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5 [overflow-wrap:anywhere]">
            <p className="text-small leading-snug font-bold text-foreground">{whole(line)}</p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-small font-extrabold text-heading tabular-nums [&_svg]:size-5">
              <span className="flex items-center gap-1.5"><FinishIcon aria-hidden /><span><OutOf n={progress.done} of={progress.total} /></span><span className="sr-only"> {s.game.levels}</span></span>
              <span className="flex items-center gap-1.5"><StarIcon aria-hidden /><span><OutOf n={progress.stars} of={progress.maxStars} /></span><span className="sr-only"> {s.game.stars}</span></span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
