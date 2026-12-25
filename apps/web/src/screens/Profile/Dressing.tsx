import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { Button, SparkleIcon, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { SignId } from '@/avatar/closet';
import { NONE, TINT_OF, describeLook, dressIn, fitLook, mayBeEmpty, paint, putOn, stand, surprise } from '@/avatar/dress';
import { nameFor, nameOrder, nameParts, nameText, turnName, type NickName } from '@/avatar/names';
import { useAvatar } from '@/avatar/store';
import { STANCES, type DrawerId, type Look, type Outfit, type Stance, type Wardrobe } from '@/avatar/types';
import { newlyWon, ownedBy, pieceKey, wayTo, type Won } from '@/avatar/unlock';
import type { Closet } from '@/avatar/useCloset';
import { useVoice } from '@/games/kit/voice';
import type { GamificationData } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { Choice, Colours, LockedKey, NoneKey, PickKey, PieceKey, SHELF } from './Keys';
import { Stage } from './Stage';
import { DressingSound } from './sound';
import { PROFILE_STRINGS, type OpenId, type ProfileStrings } from './strings';

/** The signs in the order a child meets them: who, then what is most fun. */
const SIGNS: readonly SignId[] = ['kind', 'sets', 'hat', 'hair', 'glasses', 'clothes', 'back', 'hand', 'pal', 'scene', 'eyes', 'mouth', 'marks', 'stance', 'name'];
/** The drawer left open, for coming back to the page in the same visit. */
let lastOpen: SignId = 'kind';

/** Sounds for the page: made at the first tap (browsers ask for one), gone with the page. */
function useDressingSound(): () => DressingSound {
  const sound = useRef<DressingSound | null>(null);
  useEffect(() => () => { sound.current?.dispose(); sound.current = null; }, []);
  return useCallback(() => {
    sound.current ??= new DressingSound(() => { const s = useSettings.getState(); return s.muted ? 0 : s.sfxVolume; });
    sound.current.unlock();
    return sound.current;
  }, []);
}

/**
 * The look as a drawer's keys show it: only what can be seen on them, and the same object while that stays the same, so
 * a hat put on draws one new picture and not forty.
 */
function useShown(look: Look, open: OpenId, { first }: Wardrobe): Look {
  const { kind, eyes, mouth } = look.pieces;
  const { hair, hat, clothes, back } = look.tints;
  // (every kind comes in a colour of its own: `body` on its key)
  const body = open === 'kind' ? first.tints.body : look.tints.body;
  const [who, sees, says] = [open === 'kind' ? first.pieces.kind : kind, open === 'eyes' ? first.pieces.eyes : eyes, open === 'mouth' ? first.pieces.mouth : mouth];
  return useMemo(() => {
    const bare = Object.fromEntries(Object.keys(first.pieces).map((d) => [d, mayBeEmpty(d as DrawerId) ? NONE : first.pieces[d as DrawerId]])) as Look['pieces'];
    return { pieces: { ...bare, kind: who, eyes: sees, mouth: says }, tints: { body, hair, hat, clothes, back }, stance: 'idle' };
  }, [first, who, sees, says, body, hair, hat, clothes, back]);
}

/** Whether a ready-made set is what the character wears now. */
const wears = (look: Look, o: Outfit) => (Object.keys(o.pieces) as DrawerId[]).every((d) => look.pieces[d] === o.pieces[d]);

/** The signs of the drawers: one row that slides on a phone, all of them with their words on a wide screen. */
function Signs({ closet, open, gifts, s, still, onOpen, className }: { closet: Closet | null; open: OpenId; gifts: number; s: ProfileStrings; still: boolean; onOpen(id: OpenId): void; className?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const ids: OpenId[] = gifts ? ['new', ...SIGNS] : [...SIGNS];
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el && on) el.scrollTo?.({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  }, [open, still]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = ids.indexOf(open);
    const to: number | undefined = { ArrowRight: (at + 1) % ids.length, ArrowLeft: (at - 1 + ids.length) % ids.length, Home: 0, End: ids.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    onOpen(ids[to]!);
    row.current?.querySelector<HTMLElement>(`[data-sign="${ids[to]!}"]`)?.focus();
  };
  return (
    <div ref={row} role="tablist" aria-label={s.signs.label} onKeyDown={onKeyDown}
      className={cn('relative -mx-4 flex gap-2 overflow-x-auto bg-background px-4 pt-2.5 pb-2 [scrollbar-width:none] sm:-mx-5 sm:px-5 split:mx-0 split:px-1 split:pt-1 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] lg:overflow-visible', className)}>
      {ids.map((id) => (
        <button key={id} type="button" role="tab" id={`sign-${id}`} aria-selected={id === open} aria-controls="drawer" tabIndex={id === open ? 0 : -1} data-sign={id} data-pad-start={id === open ? '' : undefined} title={s.signs.names[id]} onClick={() => onOpen(id)}
          className={cn('relative grid h-15 w-15 shrink-0 cursor-pointer place-items-center content-center gap-0.5 rounded-2xl border-2 border-b-4 transition-[background-color,border-color,translate] duration-150 ease-out active:translate-y-0.5 active:border-b-2 lg:h-auto lg:w-auto lg:py-1.5 [&_svg]:pointer-events-none',
            id === open ? 'border-blue-300 bg-info-soft' : 'border-border-strong bg-card hover:bg-muted')}>
          <span aria-hidden className="grid size-10 place-items-center [&>svg]:size-full">{id === 'new' ? <SparkleIcon /> : closet && <closet.DrawerIcon id={id} />}</span>
          <span className={cn('sr-only text-caption leading-tight font-extrabold lg:not-sr-only', id === open ? 'text-info-text' : 'text-foreground')}>{s.signs.names[id]}</span>
          {id === 'new' && <span aria-hidden className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-green-700 px-1 text-[0.6875rem] leading-none font-black text-white tabular-nums ring-2 ring-background">{gifts}</span>}
        </button>
      ))}
    </div>
  );
}

/** A figure on a key: a set, a stance. */
const Small = memo(function Small({ closet, look, stance = 'idle' }: { closet: Closet; look: Look; stance?: Stance }) {
  return <closet.Avatar look={look} pose={stance} motion={false} shadow={false} className="size-[88%]" />;
});

/** The name, two words turned by arrows; each new one is said aloud where the device has a voice. */
function NameTurner({ name, locale, s, voice, onName }: { name: NickName; locale: Locale; s: ProfileStrings; voice: { can: boolean; say(line: string): void }; onName(next: NickName): void }) {
  const words = nameParts(name, locale);
  return (
    <div className="grid max-w-md gap-3">
      {nameOrder(locale).map((part) => (
        <div key={part} role="group" aria-label={s.name[part]} className="flex items-center gap-2 rounded-2xl bg-muted p-2">
          <Button variant="neutral" size="icon-lg" className="bg-card" data-turn={`${part}-back`} aria-label={`${s.name[part]}: ${s.name.before}`} onClick={() => onName(turnName(name, part, -1))}><ArrowLeft aria-hidden /></Button>
          <span aria-live="polite" className="min-w-0 flex-1 text-center text-h3 leading-tight font-black [overflow-wrap:anywhere] text-heading">{words[part]}</span>
          <Button variant="neutral" size="icon-lg" className="bg-card" data-turn={`${part}-on`} aria-label={`${s.name[part]}: ${s.name.after}`} onClick={() => onName(turnName(name, part, 1))}><ArrowRight aria-hidden /></Button>
        </div>
      ))}
      {voice.can && <Button variant="secondary" data-listen="" leading={<Volume2 aria-hidden />} onClick={() => voice.say(nameText(name, locale))}>{s.name.listen}</Button>}
    </div>
  );
}

/** The things still to be won, after the ones that are the child's. */
const ToWin = ({ s, children }: { s: ProfileStrings; children: ReactNode }) => (
  <section aria-label={s.toWin} className="grid gap-2.5 pt-1">
    <h3 className="text-small font-extrabold text-muted-foreground">{s.toWin}</h3>
    <div className={cn(SHELF, 'gap-y-4 lg:gap-y-5')}>{children}</div>
  </section>
);

/**
 * Dressing up: the stage with the character, the signs of the drawers and the drawer that is open. Every choice is kept
 * as it is made and can be stepped back from; there is nothing to save and nothing to close.
 */
export function Dressing({ closet, data, locale, still, titleId }: { closet: Closet | null; data: GamificationData; locale: Locale; still: boolean; titleId: string }) {
  const s = PROFILE_STRINGS[locale];
  const { look: kept, name: given, past, future, won } = useAvatar();
  const w = closet?.WARDROBE;
  const look = useMemo(() => (w ? fitLook(kept, w) : null), [w, kept]);
  const name = given ?? nameFor(look?.pieces.kind ?? 'fox');
  const called = nameText(name, locale);
  const [open, setOpen] = useState<OpenId>(lastOpen);
  const [gifts, setGifts] = useState<readonly Won[]>([]);
  const [bursts, setBursts] = useState(0);
  const sound = useDressingSound();
  const voice = useVoice('', false, locale);
  const section = useRef<HTMLElement>(null);
  const owns = useMemo(() => ownedBy(data, won), [data, won]);

  // (read by the keys, which keep the same function while everything round them changes)
  const now = useRef({ look, past, w });
  now.current = { look, past, w };
  const change = useCallback((make: (look: Look, w: Wardrobe) => Look) => {
    const { look: from, w: all } = now.current;
    if (from && all) useAvatar.getState().wear(make(from, all), from);
  }, []);

  // what was won since the last visit: told once, with joy, and kept in a drawer of its own while the page is open
  useEffect(() => {
    const fresh = w ? newlyWon(w, data, won) : [];
    if (!fresh.length) return;
    setGifts((g) => [...g, ...fresh]);
    setBursts((n) => n + 1);
    // (a child who has nobody yet begins with who it is)
    if (useAvatar.getState().look) setOpen('new');
    useAvatar.getState().tellWon(fresh.map(({ drawer, piece }) => pieceKey(drawer, piece.id)));
    sound().win();
  }, [w, data, won, sound]);

  const onOpen = useCallback((id: OpenId) => {
    if (id !== 'new') lastOpen = id;
    setOpen(id);
    sound().open();
    // a drawer opens at its first keys, not where the last one was left
    const top = section.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollBy({ top, behavior: 'instant' });
  }, [sound]);
  const step = useCallback((on: boolean) => {
    const { past: p, future: f, back, forward } = useAvatar.getState();
    if (!(on ? f : p).length) return;
    sound().turn(on);
    if (on) forward(); else back();
  }, [sound]);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('[role="dialog"]')) return;
      const key = e.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      e.preventDefault();
      step(key === 'y' || e.shiftKey);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  /** A key names its drawer and its piece, so one from the drawer of new things works as the same one in its own. */
  const pick = useCallback((key: string) => {
    const [drawer, id] = key.split('/') as [DrawerId, string];
    if (now.current.look?.pieces[drawer] === id && useAvatar.getState().look) return;
    sound()[id === NONE ? 'off' : 'wear']();
    change((from, all) => putOn(from, drawer, id, all, now.current.past));
  }, [change, sound]);
  const pickSet = useCallback((id: string) => { sound().mix(); change((from, all) => dressIn(from, all.outfits.find((o) => o.id === id)!)); }, [change, sound]);
  const pickStance = useCallback((id: string) => { sound().wear(); change((from) => stand(from, id as Stance)); }, [change, sound]);

  return (
    <section ref={section} aria-label={s.signs.label} data-dressing="" className="grid grid-cols-[minmax(0,1fr)] content-start [--stage:clamp(176px,38svh,416px)] split:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] split:grid-rows-[auto_1fr] split:gap-x-5 split:[--stage:min(36rem,calc(100svh-2rem))] lg:gap-x-10 short:[--stage:calc(100svh-1rem)]">
      <Stage closet={closet} look={look} name={called} described={look && w ? s.figure(called, describeLook(look, w, locale)) : called} titleId={titleId} s={s} still={still} posing={open === 'stance'} won={bursts}
        canBack={past.length > 0} canForward={future.length > 0} onBack={() => step(false)} onForward={() => step(true)} onRename={() => onOpen('name')}
        onSurprise={() => { sound().mix(); change((from, all) => surprise(from, all, owns)); }}
        onPoke={() => { sound().hello(); voice.say(called); }}
        className="sticky top-0 z-20 h-(--stage) max-[19rem]:static split:top-4 split:row-span-2 split:self-start short:top-2" />
      <Signs closet={closet} open={open} gifts={gifts.length} s={s} still={still} onOpen={onOpen} className="sticky top-(--stage) z-20 max-[19rem]:static split:static short:sticky short:top-0" />
      <div role="tabpanel" id="drawer" aria-labelledby={`sign-${open}`} data-drawer={open} className="grid min-h-60 grid-cols-[minmax(0,1fr)] content-start gap-3 pt-1 split:px-1">
        {closet && look && <Drawer key={open} open={open} closet={closet} look={look} gifts={gifts} owns={owns} data={data} locale={locale} s={s} past={past} pick={pick} pickSet={pickSet} pickStance={pickStance}
          onPaint={(id) => { const tint = open === 'name' || open === 'new' || open === 'sets' || open === 'stance' ? undefined : TINT_OF[open]; if (tint) { sound().paint(); change((from) => paint(from, tint, id)); } }}
          turner={<NameTurner name={name} locale={locale} s={s} voice={voice} onName={(next) => { sound().open(); useAvatar.getState().rename(next); voice.say(nameText(next, locale)); }} />} />}
      </div>
    </section>
  );
}

/** The drawer that is open: its name and what is worn from it, its colours, the child's own things, those still to be won. */
function Drawer({ open, closet, look, gifts, owns, data, locale, s, past, pick, pickSet, pickStance, onPaint, turner }: {
  open: OpenId; closet: Closet; look: Look; gifts: readonly Won[]; owns: ReturnType<typeof ownedBy>; data: GamificationData; locale: Locale; s: ProfileStrings; past: readonly Look[];
  pick(key: string): void; pickSet(id: string): void; pickStance(id: string): void; onPaint(id: string): void; turner: ReactNode;
}) {
  const w = closet.WARDROBE;
  const shown = useShown(look, open, w);
  const { pieces, tints } = look;
  // the figure on a stance's key: everything it wears, and the same object from one stance to the next
  const posed = useMemo<Look>(() => ({ pieces, tints, stance: 'idle' }), [pieces, tints]);
  const sets = useMemo(() => w.outfits.map((o) => dressIn({ ...shown, pieces: { ...shown.pieces, hair: pieces.hair } }, o)), [w, shown, pieces.hair]);
  const title = (worn?: string) => (
    <h2 className="flex flex-wrap items-baseline gap-x-2 text-body leading-tight font-black text-heading short:sr-only">{s.signs.names[open]}
      <span aria-live="polite" className="text-small font-bold text-muted-foreground">{worn}</span></h2>
  );
  if (open === 'name') return <>{title()}{turner}</>;
  if (open === 'stance') return <>{title(s.stances[look.stance])}<Choice label={s.signs.names.stance} className={SHELF}>{STANCES.map((id) => (
    <PickKey key={id} id={id} name={s.stances[id]} on={look.stance === id} onPick={pickStance}><Small closet={closet} look={posed} stance={id} /></PickKey>))}</Choice></>;
  if (open === 'sets') {
    const worn = w.outfits.findIndex((o) => wears(look, o));
    return <>{title(w.outfits[worn]?.name[locale])}<Choice label={s.signs.names.sets} className={SHELF}>{w.outfits.map((o, i) => (
      <PickKey key={o.id} id={o.id} name={o.name[locale]} on={i === worn} first={worn < 0 && i === 0} onPick={pickSet}><Small closet={closet} look={sets[i]!} /></PickKey>))}</Choice></>;
  }
  if (open === 'new') return (
    <>
      <h2 role="status" className="text-body leading-tight font-black text-heading">{s.won(gifts.map(({ piece }) => piece.name[locale]))}</h2>
      <div className={cn(SHELF, 'gap-y-4')}>{gifts.map(({ drawer, piece }) => (
        <PieceKey key={pieceKey(drawer, piece.id)} toggle closet={closet} drawer={drawer} piece={piece} shown={shown} locale={locale} on={pieces[drawer] === piece.id} onPick={pick} />))}</div>
    </>
  );
  const own = w.drawers[open].filter((p) => owns(open, p));
  const locked = w.drawers[open].filter((p) => !owns(open, p));
  const tint = TINT_OF[open];
  const worn = w.drawers[open].find((p) => p.id === pieces[open]);
  const isNew = new Set(gifts.map(({ drawer, piece }) => pieceKey(drawer, piece.id)));
  return (
    <>
      {title(worn?.name[locale] ?? s.none[open])}
      {tint && <Colours label={s.colour} colours={w.colours(tint, look)} chosen={tints[tint]} locale={locale} asleep={open !== 'kind' && !worn?.tinted} onPaint={onPaint} />}
      <Choice label={s.signs.names[open]} className={SHELF}>
        {mayBeEmpty(open) && <NoneKey id={pieceKey(open, NONE)} name={s.none[open] ?? ''} on={!worn} onPick={pick} />}
        {own.map((p) => (
          <PieceKey key={p.id} closet={closet} drawer={open} piece={p} shown={shown} locale={locale} on={p.id === worn?.id} onPick={pick}
            body={open === 'kind' ? putOn(look, 'kind', p.id, w, past).tints.body : undefined} fresh={isNew.has(pieceKey(open, p.id)) ? s.fresh : undefined} />
        ))}
      </Choice>
      {locked.length > 0 && <ToWin s={s}>{locked.map((p) => <LockedKey key={p.id} closet={closet} drawer={open} piece={p} shown={shown} locale={locale} s={s} {...wayTo(p.need!, data)} />)}</ToWin>}
    </>
  );
}
