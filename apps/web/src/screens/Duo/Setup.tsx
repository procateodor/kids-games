import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button, HeartIcon, cn } from '@poiana/ui';
import { SoundAsk } from '@/games/kit/SoundAsk';
import type { ShellStrings } from '@/games/kit/strings';
import type { Difficulty } from '@/games/kit/types';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';
import { BoltSign, BridgeSign, HareSign, LanesSign, SnailSign, drift } from './art';
import { INK, LeafPart, LilyPart, SIDE } from './lily';
import { Pick } from './both/Pick';
import type { Seat, When } from './both/seats';
import { GhostSign, SeatSign, TurnsSign } from './both/signs';
import { Choice } from './Choice';
import { PlayerFace, playerName, wholeName } from './Face';
import { GIFT, SIDES, type Side, type Way } from './match';
import { rowOf, type Faces, type Kids, type Who } from './store';
import type { DuoStrings } from './strings';
import { LOW, TIGHT, useMedia } from './useMedia';

/** How a player plays: the pace and the help are asked for anew each time the page opens, and never kept. */
export interface PlayerChoice { pace: Difficulty; help: boolean }

/** Nobody has chosen on this device yet, and it is not a classroom's (D-217). */
export const soundToAsk = (): boolean => {
  const { muted, classroomMode, soundAsked } = useSettings.getState();
  return muted && !classroomMode && soundAsked < SOUND_ASKS;
};

const PACE = { calm: SnailSign, classic: HareSign, turbo: BoltSign } as const;

/**
 * Who plays and how, all on one card for each of the two, each on their own side; then the two ways to play as two
 * pictures. Either starts the match at once, and neither is chosen for them.
 */
export function Setup({ game, kids, paces, faces, players, s, shell, still, places, when, ghosts, easier, waiting, onWhen, onGhosts, onFace, onPlayer, onStart, onClose }: {
  game: string; /** The children of the device, who come first in the rows. */ kids: Kids; paces: ReadonlyArray<{ id: Difficulty; name: string }>; faces: Faces; players: Readonly<Record<Side, PlayerChoice>>; s: DuoStrings;
  /** The shared words, where the sound is asked about: once, before the first match, and never between two turns. */
  shell: ShellStrings | null; still: boolean;
  /** The ways both can play at once on this screen, the one that suits it first; none where they can only take turns. */
  places: readonly Seat[]; when: When; ghosts: boolean; /** Both on one course: what help does besides its gift. */ easier: boolean; /** The way that was pressed, while the parted screen is on its way. */ waiting: Way | null; onWhen(when: When): void; onGhosts(on: boolean): void;
  onFace(side: Side, who: Who): void; onPlayer(side: Side, choice: PlayerChoice): void; onStart(way: Way): void; onClose(): void;
}) {
  const tight = useMedia(TIGHT);
  const low = useMedia(LOW);
  // Where there is hardly room for the friends the question about the sound stands in the header, not over the two ways:
  // beside the title on a screen on its side, in its place on a low upright one (it is read out all the same).
  // (asked or not is settled as the page comes, as in the line itself)
  const [asks] = useState(() => !!shell && soundToAsk());
  const beside = (low || tight) && asks;
  const alone = tight && asks;
  const page = useRef<HTMLElement>(null);
  return (
    // (the kit's key that nods for an answer keeps still here: it is the two ways to play that are to be looked at)
    <main ref={page} className="duo-pond [&_[data-sound-ask]_svg]:animate-none! grid size-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] bg-(--water) pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="mx-auto flex w-full max-w-4xl items-center gap-3 px-3 pt-3 pb-1 short:pt-2 short:pb-0">
        <Button variant="quiet" size="icon" aria-label={s.close} data-pad-back="" onClick={onClose} className="size-[48px] shrink-0 [&_svg]:size-[24px] [&_svg]:stroke-[3]"><X aria-hidden /></Button>
        <div className={alone ? 'sr-only' : cn('min-w-0 flex-1 text-center', !beside && 'pr-[60px]')}>
          <p className={cn('text-caption leading-tight font-extrabold text-balance tracking-[0.06em] text-heading uppercase', beside && 'short:sr-only')}>{s.of(game)}</p>
          <h1 tabIndex={-1} className={cn('text-h1 leading-tight font-black text-balance text-heading outline-none', beside ? 'short:text-h3' : 'short:text-h2')}>{s.who}</h1>
        </div>
        {/* (its answered key goes: the next thing to press is a way to play, which the line looks for beside itself) */}
        {beside && shell && <div onClickCapture={(e) => { if ((e.target as Element).closest('button')) page.current?.querySelector<HTMLElement>('[data-start]')?.focus({ preventScroll: true }); }} className={alone ? 'min-w-0 flex-1 *:py-1 [&_button]:min-h-[48px] [&_button]:flex-row [&_button]:min-w-0 [&_button]:gap-1.5 [&_button]:px-2 [&_button_svg]:size-6 max-[359px]:*:px-2 max-[359px]:[&_button]:gap-1 max-[359px]:[&_button]:px-1.5 max-[359px]:[&_button_svg]:size-5' : 'w-[min(60%,384px)] shrink-0 *:py-0'}><SoundAsk t={shell} /></div>}
      </header>
      <div className="min-h-0 overflow-y-auto [scrollbar-width:thin]">
        <div className={cn('mx-auto grid min-h-full w-full max-w-4xl grid-cols-2 content-center sm:gap-5 sm:px-5 max-[272px]:grid-cols-1 short:gap-2 short:px-2 short:pb-1.5', tight ? 'gap-1.5 px-2 pb-2' : 'gap-2 px-3 pb-3')}>
          {SIDES.map((side) => (
            <Player key={side} side={side} tight={tight} row={rowOf(kids, side)} who={faces[side]} choice={players[side]} paces={paces} easier={easier ? s.both.easier : ''} s={s} still={still} onFace={(who) => onFace(side, who)} onChoice={(choice) => onPlayer(side, choice)} />
          ))}
        </div>
      </div>
      <div role="group" aria-label={s.ways.label} className={cn('border-t-2 border-border bg-card px-3 short:pt-2 short:pb-[max(8px,env(safe-area-inset-bottom))]', tight ? 'pt-2 pb-[max(8px,env(safe-area-inset-bottom))]' : 'pt-3 pb-[max(12px,env(safe-area-inset-bottom))]')}>
        <div className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-2 sm:gap-5 [&>[data-sound-ask]]:col-span-2">
          {asks && !beside && shell && <SoundAsk t={shell} />}
          {places.length > 0 && (
            <div className="col-span-2 flex flex-wrap items-stretch justify-center gap-2 *:min-w-0">
              <div role="radiogroup" aria-label={s.both.how} className="flex min-w-0 gap-2">
                {(['turns', ...places] as const).map((at) => (
                  <Pick key={at} on={when === at} role="radio" name={s.both[at]} data-when={at} onClick={() => onWhen(at)} className="px-3">{at === 'turns' ? <TurnsSign className="h-[38px]" /> : <SeatSign seat={at} className="h-[38px]" />}</Pick>
                ))}
              </div>
              {when !== 'turns' && <Pick on={ghosts} role="switch" name={s.both.ghosts} data-ghosts="" onClick={() => onGhosts(!ghosts)} className="px-3"><GhostSign className="h-[26px]" /></Pick>}
            </div>
          )}
          <WayKey name={s.ways.together} about={s.ways.togetherAbout} tight={tight} low={places.length > 0 && low} picture={<BridgeSign className="w-full" />} paint="face-primary" main busy={waiting === 'together'} onClick={() => onStart('together')} />
          <WayKey name={s.ways.race} about={s.ways.raceAbout} tight={tight} low={places.length > 0 && low} picture={<LanesSign className="w-full" />} paint="face-super" busy={waiting === 'race'} onClick={() => onStart('race')} />
        </div>
      </div>
    </main>
  );
}

/**
 * A way to play. Its words stand on a card in the key's colour, not on the colour itself, where white was hard to read;
 * a word is never broken in two: it is as large as the key is wide enough for.
 */
function WayKey({ name, about, picture, paint, main, tight, low, busy, onClick }: { name: string; about: string; tight: boolean; /** Little height is left for it. */ low: boolean; busy: boolean; picture: React.ReactNode; paint: string; main?: boolean; onClick(): void }) {
  return (
    <button type="button" data-way={name} data-pad-main={main ? '' : undefined} data-start={main ? '' : undefined} aria-busy={busy || undefined} onClick={onClick}
      className={cn(busy && 'animate-pulse', 'pressable grid min-w-0 cursor-pointer grid-cols-[minmax(0,1fr)] rounded-[min(var(--radius-2xl),24px)] p-[6px] text-center short:p-[4px] short:text-left', paint)}>
      <span className={cn('grid min-w-0 grid-cols-[minmax(0,1fr)] content-center justify-items-center rounded-[min(var(--radius-xl),18px)] bg-card p-[6px] short:grid-cols-[minmax(0,min(112px,36%))_minmax(0,1fr)] short:items-center short:justify-items-start short:gap-2 short:p-[2px]', tight ? 'gap-0.5 p-[4px]' : 'gap-1')}>
        <span className={cn('duo-pond grid w-full place-items-center rounded-lg bg-(--water) px-2 py-1 short:max-w-none', tight ? 'max-w-[136px]' : low ? 'max-w-[9rem]' : 'max-w-[12rem]')}>{picture}</span>
        <span className="@container grid w-full min-w-0 grid-cols-[minmax(0,1fr)]">
          <span className="text-[length:min(var(--text-h3),18cqi)] leading-tight font-black text-heading">{name}</span>
          <span className="text-small leading-tight font-bold text-foreground max-[359px]:sr-only">{about}</span>
        </span>
      </span>
    </button>
  );
}

function Player({ side, tight, row, who, choice, paces, easier, s, still, onFace, onChoice }: {
  side: Side; tight: boolean; row: readonly Who[]; who: Who; choice: PlayerChoice; paces: ReadonlyArray<{ id: Difficulty; name: string }>; easier: string; s: DuoStrings; still: boolean; onFace(who: Who): void; onChoice(choice: PlayerChoice): void;
}) {
  // the friend hops as it is chosen, and as anything is chosen for it
  const [hops, setHops] = useState(0);
  const pace = paces.find((p) => p.id === choice.pace) ?? paces[0];
  return (
    <section aria-label={s.player[side]} data-player={side} className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start sm:mx-auto sm:w-full sm:max-w-sm short:max-w-none short:grid-cols-[clamp(64px,11vw,112px)_minmax(0,1fr)] short:items-center short:gap-1">
      <div className="relative z-10 grid justify-items-center">
        <OnLeaf side={side} still={still}><PlayerFace key={who} who={who} size={132} still={still} react={hops} pose="wave" flip={side === 'right'} shadow={false} className={cn(tight ? 'size-[clamp(52px,calc(30svh-122px),96px)]' : 'size-[clamp(84px,15svh,132px)] short:size-[clamp(60px,20svh,100px)]', !still && 'animate-pop')} /></OnLeaf>
        <p className={cn('relative max-w-full leading-tight font-black text-heading [overflow-wrap:anywhere] short:text-caption short:whitespace-nowrap', tight ? 'mt-1 mb-0.5 text-small' : 'mt-2.5 mb-1 text-h3',
          // („Monstrulețul” is wider than its place beside the choices)
          playerName(who).length > 10 && 'short:text-[12px] short:tracking-[-0.04em]')}>{playerName(who)}</p>
      </div>
      <div className={cn('grid min-w-0 grid-cols-[minmax(0,1fr)] rounded-[min(var(--radius-3xl),32px)] bg-card sm:gap-3 sm:p-4 short:gap-1 short:border-3 short:p-1', tight ? 'gap-1 border-3 p-[3px]' : 'gap-2 border-4 p-2', SIDE[side].edge)}>
        <Choice side={side} label={s.friend} value={who} start={side === 'left'} onChoose={(id) => { onFace(id); setHops((n) => n + 1); }}
          // (seven of them: the last row stands in the middle)
          className={cn('flex flex-wrap justify-center *:min-w-[44px]', tight ? 'gap-[2px] *:h-[44px] *:flex-[0_0_calc((100%-4px)/3)]' : 'gap-[6px] *:flex-[0_0_calc((100%-12px)/3)] sm:gap-[8px] sm:[@media(min-height:880px)]:*:h-[68px] sm:*:flex-[0_0_calc((100%-24px)/4)] short:gap-[4px] short:*:h-[44px] short:*:flex-[0_0_calc((100%-12px)/4)]')}
          options={row.map((id) => ({ id, name: wholeName(id), picture: <PlayerFace who={id} size={36} head still className={tight ? undefined : 'sm:[@media(min-height:880px)]:size-[56px]'} /> }))} />
        <div className={cn('grid grid-cols-[minmax(0,1fr)]', tight ? 'gap-1' : 'gap-1.5 short:grid-cols-[minmax(0,1fr)_44px] short:items-center short:gap-[4px]')}>
          <Choice side={side} label={s.pace} value={choice.pace} onChoose={(id) => { onChoice({ ...choice, pace: id }); setHops((n) => n + 1); }}
            className={cn('grid grid-cols-3', tight ? 'gap-[2px] *:h-[44px]' : 'gap-[6px] sm:gap-[8px] sm:[@media(min-height:880px)]:*:h-[60px] short:gap-[2px]')}
            options={paces.map(({ id, name }) => { const Sign = PACE[id]; return { id, name, picture: <Sign className={cn('size-[32px]', !tight && 'sm:[@media(min-height:880px)]:size-[44px]')} /> }; })} />
          {!tight && <p aria-hidden className="text-center text-small font-extrabold text-heading short:hidden">{pace?.name}</p>}
          <button type="button" role="switch" aria-checked={choice.help} aria-label={`${s.help}. ${s.helpAbout(GIFT)}${easier && `. ${easier}`}`} title={s.helpAbout(GIFT)} data-help=""
            onClick={() => { onChoice({ ...choice, help: !choice.help }); setHops((n) => n + 1); }}
            className={cn('flex min-w-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-2 py-1 short:px-0 text-small leading-tight font-extrabold text-heading transition-[background-color,border-color,translate] duration-150 ease-out active:translate-y-0.5', tight ? 'min-h-[44px]' : 'min-h-[48px]',
              choice.help ? [SIDE[side].edge, SIDE[side].soft] : 'border-border-strong bg-card hover:bg-muted')}>
            <HeartIcon className={cn('size-[24px] shrink-0 transition-[filter,opacity]', !choice.help && 'opacity-45 grayscale')} />
            <span className="min-w-0 short:sr-only">{s.help}{choice.help && easier && <span className="block text-caption leading-none font-bold">{easier}</span>}</span>
            <span aria-hidden className={cn('relative h-[22px] w-[36px] shrink-0 rounded-full transition-[background-color] duration-150 max-[413px]:hidden short:hidden', choice.help ? (side === 'left' ? 'bg-blue-500' : 'bg-orange-500') : 'bg-track')}>
              <span className={cn('absolute top-[3px] left-[3px] size-[16px] rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/.3)] transition-[translate] duration-200 ease-(--ease-spring)', choice.help && 'translate-x-[14px]')} />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}

/** A friend standing on a lily's leaf, a flower of the player's colour beside it. */
export function OnLeaf({ side, still, children }: { side: Side; still: boolean; children: React.ReactNode }) {
  return (
    <div className="relative grid justify-items-center">
      <svg aria-hidden viewBox="-64 -30 128 60" className="absolute bottom-[-9%] w-[clamp(100px,150%,190px)] overflow-visible short:w-full">
        <ellipse cx="0" cy="6" rx="60" ry="21" fill="none" stroke="var(--shine)" strokeWidth="2.5" opacity=".6" />
        <g transform="scale(1.080)"><LeafPart /></g>
        <g transform={`translate(${side === 'left' ? -42 : 42} -2)`}><g style={still ? undefined : { ...drift('duo-sway', 4), transformOrigin: '0 0' }}><g transform="scale(.72)"><LilyPart {...INK[side]} /></g></g></g>
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
