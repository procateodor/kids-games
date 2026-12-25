import { useState } from 'react';
import { X } from 'lucide-react';
import { Button, CHARACTER_IDS, HeartIcon, cn, type CharacterId } from '@poiana/ui';
import { SoundAsk } from '@/games/kit/SoundAsk';
import { useShortScreen } from '@/games/kit/screen';
import type { ShellStrings } from '@/games/kit/strings';
import type { Difficulty } from '@/games/kit/types';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';
import { BoltSign, BridgeSign, HareSign, LanesSign, SnailSign, drift } from './art';
import { INK, LeafPart, LilyPart, SIDE } from './lily';
import { Choice } from './Choice';
import { PlayerFace, playerName } from './Face';
import { GIFT, SIDES, type Side, type Way } from './match';
import type { Faces } from './store';
import type { DuoStrings } from './strings';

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
export function Setup({ game, paces, faces, players, s, shell, still, onFace, onPlayer, onStart, onClose }: {
  game: string; paces: ReadonlyArray<{ id: Difficulty; name: string }>; faces: Faces; players: Readonly<Record<Side, PlayerChoice>>; s: DuoStrings;
  /** The shared words, where the sound is asked about: once, before the first match, and never between two turns. */
  shell: ShellStrings | null; still: boolean;
  onFace(side: Side, who: CharacterId): void; onPlayer(side: Side, choice: PlayerChoice): void; onStart(way: Way): void; onClose(): void;
}) {
  // (on a phone held sideways the question about the sound stands beside the title: under it there is hardly room for the friends)
  const short = useShortScreen();
  // (asked or not is settled as the page comes, as in the line itself)
  const [asks] = useState(() => !!shell && soundToAsk());
  const beside = short && asks;
  return (
    // (the kit's key that nods for an answer keeps still here: it is the two ways to play that are to be looked at)
    <main className="duo-pond [&_[data-sound-ask]_svg]:animate-none! grid size-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] bg-(--water) pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="mx-auto flex w-full max-w-4xl items-center gap-3 px-3 pt-3 pb-1 short:pt-2 short:pb-0">
        <Button variant="quiet" size="icon" aria-label={s.close} data-pad-back="" onClick={onClose} className="size-[48px] shrink-0 [&_svg]:size-[24px] [&_svg]:stroke-[3]"><X aria-hidden /></Button>
        <div className={cn('min-w-0 flex-1 text-center', !beside && 'pr-[60px]')}>
          <p className={cn('text-caption leading-tight font-extrabold text-balance tracking-[0.06em] text-heading uppercase', beside && 'sr-only')}>{s.of(game)}</p>
          <h1 tabIndex={-1} className={cn('text-h1 leading-tight font-black text-balance text-heading outline-none', beside ? 'text-h3' : 'short:text-h2')}>{s.who}</h1>
        </div>
        {beside && shell && <div className="w-[min(60%,384px)] shrink-0 *:py-0"><SoundAsk t={shell} /></div>}
      </header>
      <div className="min-h-0 overflow-y-auto [scrollbar-width:thin]">
        <div className="mx-auto grid min-h-full w-full max-w-4xl grid-cols-2 content-center gap-2 px-3 pb-3 sm:gap-5 sm:px-5 max-[17rem]:grid-cols-1 short:gap-2 short:px-2 short:pb-1.5">
          {SIDES.map((side) => (
            <Player key={side} side={side} who={faces[side]} choice={players[side]} paces={paces} s={s} still={still} onFace={(who) => onFace(side, who)} onChoice={(choice) => onPlayer(side, choice)} />
          ))}
        </div>
      </div>
      <div role="group" aria-label={s.ways.label} className="border-t-2 border-border bg-card px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pt-2 short:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-2 sm:gap-5 [&>[data-sound-ask]]:col-span-2">
          {!short && shell && <SoundAsk t={shell} />}
          <WayKey name={s.ways.together} about={s.ways.togetherAbout} picture={<BridgeSign className="w-full" />} paint="face-primary" main onClick={() => onStart('together')} />
          <WayKey name={s.ways.race} about={s.ways.raceAbout} picture={<LanesSign className="w-full" />} paint="face-super" onClick={() => onStart('race')} />
        </div>
      </div>
    </main>
  );
}

function WayKey({ name, about, picture, paint, main, onClick }: { name: string; about: string; picture: React.ReactNode; paint: string; main?: boolean; onClick(): void }) {
  return (
    <button type="button" data-bright-surface="" data-way={name} data-pad-main={main ? '' : undefined} data-start={main ? '' : undefined} onClick={onClick}
      className={cn('pressable grid min-w-0 cursor-pointer content-center justify-items-center gap-1.5 rounded-2xl p-2 text-center [overflow-wrap:anywhere] short:grid-cols-[minmax(0,min(7rem,38%))_minmax(0,1fr)] short:items-center short:justify-items-start short:gap-3 short:text-left', paint)}>
      <span className="duo-pond grid w-full max-w-[12rem] place-items-center short:max-w-none rounded-xl bg-(--water) px-2 py-1">{picture}</span>
      <span className="grid min-w-0">
        <span className="text-h3 leading-tight font-black">{name}</span>
        <span className="text-caption leading-snug font-bold max-[359px]:sr-only">{about}</span>
      </span>
    </button>
  );
}

function Player({ side, who, choice, paces, s, still, onFace, onChoice }: {
  side: Side; who: CharacterId; choice: PlayerChoice; paces: ReadonlyArray<{ id: Difficulty; name: string }>; s: DuoStrings; still: boolean; onFace(who: CharacterId): void; onChoice(choice: PlayerChoice): void;
}) {
  // the friend hops as it is chosen, and as anything is chosen for it
  const [hops, setHops] = useState(0);
  const pace = paces.find((p) => p.id === choice.pace) ?? paces[0];
  return (
    <section aria-label={s.player[side]} data-player={side} className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start sm:mx-auto sm:w-full sm:max-w-sm short:max-w-none short:grid-cols-[clamp(4rem,11vw,7rem)_minmax(0,1fr)] short:items-center short:gap-1">
      <div className="relative z-10 grid justify-items-center">
        <OnLeaf side={side} still={still}><PlayerFace key={who} who={who} size={132} still={still} react={hops} pose="wave" flip={side === 'right'} shadow={false} className={cn('size-[clamp(84px,15svh,132px)] short:size-[clamp(60px,20svh,100px)]', !still && 'animate-pop')} /></OnLeaf>
        <p className="relative mt-2.5 mb-1 max-w-full text-h3 leading-tight font-black text-heading [overflow-wrap:anywhere] short:text-small">{playerName(who)}</p>
      </div>
      <div className={cn('grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 rounded-3xl border-4 bg-card p-2 sm:gap-3 sm:p-4 short:gap-1 short:border-3 short:p-1', SIDE[side].edge)}>
        <Choice side={side} label={s.friend} value={who} start={side === 'left'} onChoose={(id) => { onFace(id); setHops((n) => n + 1); }}
          // (seven of them: the last row stands in the middle)
          className="flex flex-wrap justify-center gap-1.5 *:min-w-[44px] *:flex-[0_0_calc((100%-12px)/3)] sm:gap-2 sm:*:flex-[0_0_calc((100%-24px)/4)] short:gap-1 short:*:flex-[0_0_calc((100%-12px)/4)]"
          options={CHARACTER_IDS.map((id) => ({ id, name: playerName(id), picture: <PlayerFace who={id} size={36} head still /> }))} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5 short:grid-cols-[minmax(0,1fr)_auto] short:items-center">
          <Choice side={side} label={s.pace} value={choice.pace} onChoose={(id) => { onChoice({ ...choice, pace: id }); setHops((n) => n + 1); }}
            className="grid grid-cols-3 gap-1.5 sm:gap-2"
            options={paces.map(({ id, name }) => { const Sign = PACE[id]; return { id, name, picture: <Sign className="size-[32px]" /> }; })} />
          <p aria-hidden className="text-center text-small font-extrabold text-heading short:hidden">{pace?.name}</p>
          <button type="button" role="switch" aria-checked={choice.help} aria-label={`${s.help}. ${s.helpAbout(GIFT)}`} title={s.helpAbout(GIFT)} data-help=""
            onClick={() => { onChoice({ ...choice, help: !choice.help }); setHops((n) => n + 1); }}
            className={cn('flex min-h-[48px] min-w-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-2 py-1 text-small leading-tight font-extrabold text-heading transition-[background-color,border-color,translate] duration-150 ease-out active:translate-y-0.5',
              choice.help ? [SIDE[side].edge, SIDE[side].soft] : 'border-border-strong bg-card hover:bg-muted')}>
            <HeartIcon className={cn('size-[24px] shrink-0 transition-[filter,opacity]', !choice.help && 'opacity-45 grayscale')} />
            <span className="min-w-0 short:sr-only">{s.help}</span>
            <span aria-hidden className={cn('relative h-[22px] w-[36px] shrink-0 rounded-full transition-[background-color] duration-150 max-[374px]:hidden short:hidden', choice.help ? (side === 'left' ? 'bg-blue-500' : 'bg-orange-500') : 'bg-track')}>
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
