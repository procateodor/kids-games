import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { Button, GemIcon, SparkleIcon, cn, formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { SignId } from '@/avatar/closet';
import { buyPiece } from '@/avatar/buy';
import { NONE, TINT_OF, describeLook, dressIn, fitLook, mayBeEmpty, paint, putOn, stand, surprise } from '@/avatar/dress';
import { nameFor, nameOrder, nameParts, nameText, turnName, type NickName } from '@/avatar/names';
import { sameLook, useAvatar } from '@/avatar/store';
import { STANCES, isWish, type DrawerId, type Look, type Outfit, type Stance, type Wardrobe } from '@/avatar/types';
import { canCome, newlyWon, ownedBy, pieceKey, wayTo, type Won } from '@/avatar/unlock';
import type { Closet } from '@/avatar/useCloset';
import { SHELL_STRINGS } from '@/games/kit/strings';
import { useSpeech } from '@/platform/audio/useSpeech';
import { gamificationActions, useGamificationStore, type GamificationData } from '@/platform/gamification';
import { Choice, Colours, GemKey, LockedKey, NoneKey, PickKey, PieceKey, SHELF, WishKey } from './Keys';
import { Stage } from './Stage';
import { TryOn } from './TryOn';
import { useDressingSound } from './sound';
import { PROFILE_STRINGS, type OpenId, type ProfileStrings } from './strings';

/** The signs in the order a child meets them: who, then what is most fun. */
const SIGNS: readonly SignId[] = ['kind', 'sets', 'hat', 'hair', 'glasses', 'clothes', 'back', 'hand', 'pal', 'scene', 'eyes', 'mouth', 'marks', 'stance', 'name'];
/** The drawer left open, for coming back to the page in the same visit. */
let lastOpen: SignId = 'kind';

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
    if (!el || !on) return;
    // (measured on the screen: beside the stage the row is not what its keys' offsets count from)
    const [strip, key] = [el.getBoundingClientRect(), on.getBoundingClientRect()];
    el.scrollTo?.({ left: el.scrollLeft + key.left + key.width / 2 - strip.left - strip.width / 2, behavior: still ? 'auto' : 'smooth' });
  }, [open, still]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const at = ids.indexOf(open);
    const to: number | undefined = { ArrowRight: (at + 1) % ids.length, ArrowLeft: (at - 1 + ids.length) % ids.length, Home: 0, End: ids.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    onOpen(ids[to]!);
    row.current?.querySelector<HTMLElement>(`[data-sign="${ids[to]!}"]`)?.focus();
  };
  return (
    <div ref={row} role="tablist" aria-label={s.signs.label}
      className={cn('relative -mx-4 flex gap-2 overflow-x-auto bg-linear-to-t from-transparent to-background to-[0.625rem] px-4 pt-2.5 pb-3 [scrollbar-width:none] sm:-mx-5 sm:px-5 split:mx-0 split:px-1 split:pt-1 lg:grid lg:grid-cols-8 lg:overflow-visible', className)}>
      {ids.map((id) => (
        <button key={id} type="button" role="tab" id={`sign-${id}`} aria-selected={id === open} aria-controls="drawer" tabIndex={id === open ? 0 : -1} data-sign={id} data-pad-start={id === open ? '' : undefined} title={s.signs.names[id]} onClick={() => onOpen(id)} onKeyDown={onKeyDown}
          className={cn('relative grid h-14.5 w-15 shrink-0 cursor-pointer place-items-center content-center gap-0.5 rounded-2xl border-2 slab-key lg:h-auto lg:w-auto lg:py-1.5 [&_svg]:pointer-events-none',
            id === open ? '[--rim:var(--color-blue-300)] bg-info-soft' : 'bg-card hover:bg-muted')}>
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

/** The things still to come, after the ones that are the child's: to be won, then for gems (`aside`: how many there are). */
const ToCome = ({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) => (
  <section aria-label={title} className="grid gap-2.5 pt-1">
    <div className="flex items-center justify-between gap-2"><h3 className="text-small font-extrabold text-muted-foreground">{title}</h3>{aside}</div>
    <div className={cn(SHELF, 'gap-y-4 lg:gap-y-5')}>{children}</div>
  </section>
);

/**
 * Dressing up: the stage with the character, the signs of the drawers and the drawer that is open. Every choice is kept
 * as it is made and can be stepped back from; there is nothing to save and nothing to close.
 */
export function Dressing({ closet, data, locale, still, titleId, show = null }: { closet: Closet | null; data: GamificationData; locale: Locale; still: boolean; titleId: string; /** A piece to try on, asked for from elsewhere on the page. */ show?: { key: string } | null }) {
  const s = PROFILE_STRINGS[locale];
  const count = SHELL_STRINGS[locale].shop.price;
  const { look: kept, name: given, past, future, won, wish, saveFor } = useAvatar();
  const w = closet?.WARDROBE;
  const look = useMemo(() => (w ? fitLook(kept, w) : null), [w, kept]);
  const name = given ?? nameFor(look?.pieces.kind ?? 'fox');
  const called = nameText(name, locale);
  const [open, setOpen] = useState<OpenId>(() => (useAvatar.getState().look ? lastOpen : 'kind'));
  const [gifts, setGifts] = useState<readonly Won[]>([]);
  const [bursts, setBursts] = useState(0);
  /** Raised each time a long wish came true. */
  const [wishes, setWishes] = useState(0);
  /** Something for gems that is only tried on: shown, never kept, gone with the next choice. */
  const [trying, setTrying] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const [said, setSaid] = useState('');
  const sound = useDressingSound();
  const voice = useSpeech(locale);
  const section = useRef<HTMLElement>(null);
  const held = useHeld(section);
  const owns = useMemo(() => ownedBy(data, won), [data, won]);

  // (read by the keys, which keep the same function while everything round them changes)
  const now = useRef({ look, past, w, trying });
  now.current = { look, past, w, trying };
  const tried = useMemo(() => {
    if (!trying || !look || !w) return null;
    const [drawer, id] = trying.split('/') as [DrawerId, string];
    const piece = w.drawers[drawer].find((p) => p.id === id);
    return piece?.need && 'gems' in piece.need ? { drawer, piece, price: piece.need.gems, look: putOn(look, drawer, id, w) } : null;
  }, [trying, look, w]);
  const change = useCallback((make: (look: Look, w: Wardrobe) => Look) => {
    setTrying(null);
    const { look: from, w: all } = now.current;
    if (!from || !all) return;
    const next = make(from, all);
    useAvatar.getState().wear(next, from);
    if (!sameLook(from, next)) gamificationActions().noteDressed();
  }, [setTrying]);

  // what was won since the last visit: told once, with joy, and kept in a drawer of its own while the page is open
  useEffect(() => {
    // (asked of the store itself: run again before the page has drawn what it told, it told everything twice)
    const fresh = w ? newlyWon(w, data, useAvatar.getState().won) : [];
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
    setTrying(null);
    sound().open();
    // a drawer opens at its first keys, not where the last one was left
    const top = section.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollBy({ top, behavior: 'instant' });
  }, [sound, setOpen, setTrying]);
  const step = useCallback((on: boolean) => {
    const { past: p, future: f, back, forward } = useAvatar.getState();
    // (a step back from something tried on is to what was worn)
    if (now.current.trying && !on) { setTrying(null); sound().turn(on); return; }
    if (!(on ? f : p).length) return;
    setTrying(null);
    sound().turn(on);
    if (on) forward(); else back();
  }, [sound, setTrying]);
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
    if (now.current.look?.pieces[drawer] === id && useAvatar.getState().look) { setTrying(null); return; }
    sound()[id === NONE ? 'off' : 'wear']();
    change((from, all) => putOn(from, drawer, id, all, now.current.past));
  }, [change, sound, setTrying]);
  /** By keyboard or controller the focus goes along: to the way back beside the price, and then to the piece again. */
  const focusOn = useCallback((selector: string) => { requestAnimationFrame(() => section.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })); }, []);
  const onTry = useCallback((key: string, byKeys: boolean) => {
    if (byKeys) focusOn('[data-take-off]');
    sound().wear(); setLost(false); setTrying(key);
    // (very large text on a low screen: the stage scrolls away with the page, and with it the figure and the price)
    const stage = section.current?.firstElementChild;
    if (stage && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [sound, focusOn, setTrying, setLost]);
  const toTop = useCallback(() => { const el = section.current; if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: 'instant' }); }, []);
  useEffect(() => {
    if (!show) return;
    onOpen(show.key.split('/')[0] as DrawerId);
    onTry(show.key, true);
    toTop();
  }, [show, onOpen, onTry, toTop]);
  useEffect(() => {
    if (!wishes) return undefined;
    // (bought from the end of its drawer, it is seen on the whole stage)
    toTop();
    sound().mix();
    const t = window.setTimeout(() => sound().win(), 450);
    return () => window.clearTimeout(t);
  }, [wishes, sound, toTop]);
  const buy = () => {
    if (!tried || !w) return;
    const name = tried.piece.name[locale];
    const got = buyPiece(w, tried.drawer, tried.piece.id);
    setLost(got === 'not-kept');
    if (got !== 'bought' && got !== 'owned') return;
    setSaid(s.bought(name, count(useGamificationStore.getState().data.gems)));
    const grand = got === 'bought' && isWish(tried.piece);
    if (grand) setWishes((n) => n + 1); else setBursts((n) => n + 1);
    change((from, all) => putOn(from, tried.drawer, tried.piece.id, all));
    focusOn(`[data-key="${pieceKey(tried.drawer, tried.piece.id)}"]`);
    if (!grand) sound().win();
  };
  const pickSet = useCallback((id: string) => { sound().mix(); change((from, all) => dressIn(from, all.outfits.find((o) => o.id === id)!, all)); }, [change, sound]);
  const pickStance = useCallback((id: string) => { sound().wear(); change((from) => stand(from, id as Stance)); }, [change, sound]);

  return (
    <section ref={section} aria-label={s.signs.label} data-dressing="" data-held={held || undefined} className={cn('grid data-set:*:transition-none! [--shown:var(--stage)] data-held:[--shown:var(--held)]', !still && '*:transition-[height,margin-top,top] *:duration-200 *:ease-out', 'grid-cols-[minmax(0,1fr)] content-start [--strip:5.125rem] [--tail:calc(var(--row,4.375rem)-0.375rem)] split:[--tail:0rem] [--held:clamp(172px,22svh,240px)] [--stage:clamp(172px,calc(60svh-180px),416px)] split:[--held:var(--stage)] short:[--held:var(--stage)] split:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] split:grid-rows-[auto_1fr] split:gap-x-5 split:[--stage:min(36rem,calc(100svh-2rem))] lg:gap-x-10 short:[--stage:calc(100svh-5.25rem)]!')}>
      {/* (the row of signs stands over a margin of the stage's own as tall as it is (--strip), so that at the drawer's end the two
          leave the screen together: the row alone stayed behind, with the drawer's keys seen over it. They let go one row of keys (--tail)
          before the end, and what goes under the row fades: else the feet of the last keys stood under it as loose lines) */}
      {/* (as wide as the row of colours, which runs to the screen's edges: held at the top, the stage hides what goes under it there too) */}
      <Stage closet={closet} look={tried?.look ?? look} name={called} described={look && w ? s.figure(called, describeLook(look, w, locale)) : called} titleId={titleId} s={s} still={still} posing={open === 'stance'} won={bursts} wishes={wishes}
        canBack={past.length > 0 || !!tried} canForward={future.length > 0} onBack={() => step(false)} onForward={() => step(true)} onRename={() => onOpen('name')}
        onSurprise={() => { sound().mix(); change((from, all) => surprise(from, all, owns)); }}
        tryOn={tried && <TryOn key={trying} name={tried.piece.name[locale]} price={tried.price} gems={data.gems} note={lost ? s.notKept : undefined} locale={locale} s={s} onBuy={buy} saving={wish === trying} onSave={isWish(tried.piece) ? () => { sound().open(); saveFor(wish === trying ? null : trying); } : undefined} onOff={() => { sound().off(); setTrying(null); focusOn(`[data-gems="${tried.piece.id}"]`); }} />}
        onPoke={() => { sound().hello(); voice.say(called); }}
        className="sticky top-0 z-20 -mx-4 mb-[calc(var(--strip)+var(--tail))] h-(--shown) scroll-mb-(--held) px-4 split:mb-0 sm:-mx-5 sm:px-5 split:mx-0 split:px-0 [@media(max-width:19rem)_and_(max-height:700px)]:static split:top-4 split:row-span-2 split:self-start short:top-2" />
      <Signs closet={closet} open={open} gifts={gifts.length} s={s} still={still} onOpen={onOpen} className="sticky top-(--shown) z-20 -mt-[calc(var(--strip)+var(--tail))] mb-(--tail) split:mt-0 max-[19rem]:static split:static short:sticky short:top-0" />
      {/* (Shift and Tab brought the row of colours to rest under the pinned signs: its keys keep clear of them, but for what the page itself leaves free) */}
      <div role="tabpanel" id="drawer" aria-labelledby={`sign-${open}`} data-drawer={open} className="mt-[calc(var(--stage)-var(--shown)-var(--tail))] grid min-h-60 grid-cols-[minmax(0,1fr)] content-start gap-3 split:px-1 [--clear:calc(var(--shown)+var(--strip)-5rem)] split:[--clear:0rem] [:root[data-focus-ring]_&_:is(button,[role=radiogroup])]:scroll-mt-(--clear)">
        {closet && look && <Drawer key={open} open={open} closet={closet} look={look} gifts={gifts} owns={owns} data={data} locale={locale} s={s} past={past} pick={pick} pickSet={pickSet} pickStance={pickStance} trying={trying} onTry={onTry}
          onPaint={(id) => { const tint = open === 'name' || open === 'new' || open === 'sets' || open === 'stance' ? undefined : TINT_OF[open]; if (tint) { sound().paint(); change((from) => paint(from, tint, id)); } }}
          turner={<NameTurner name={name} locale={locale} s={s} voice={voice} onName={(next) => { sound().open(); useAvatar.getState().rename(next); voice.say(nameText(next, locale)); }} />} />}
      </div>
      <p role="status" className="sr-only">{said}</p>
    </section>
  );
}

/** The last row of keys, by which the two that are pinned let go (--tail): as high as its keys are on this screen. */
function fitRow(section: HTMLElement) {
  const row = `${[...section.querySelectorAll<HTMLElement>('#drawer button')].at(-1)?.offsetHeight ?? 0}px`;
  if (row === '0px' || section.style.getPropertyValue('--row') === row) return;
  // (at once: the margins it is in cancel each other, but not while one of them is on its way)
  section.dataset.set = '';
  section.style.setProperty('--row', row);
  void section.clientHeight;
  delete section.dataset.set;
}

/**
 * Whether the stage is small: on a phone it and the row of signs held nearly half of the screen while the child looked
 * through a drawer. Once the page has gone on by as much as the stage gives up, it takes its small size, and what it gave
 * stays under the row of signs as a margin of the drawer: nothing in the page moves but the two that are pinned, and the drawer shows a row more.
 */
function useHeld(section: RefObject<HTMLElement | null>): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const look = () => {
      const stage = section.current?.firstElementChild;
      if (!stage) return;
      const css = getComputedStyle(stage);
      fitRow(section.current!);
      // (its height and the margins under it that make up for it: the whole size, at any moment of the change)
      const [signs, drawer] = ['[role="tablist"]', '#drawer'].map((at) => getComputedStyle(section.current!.querySelector(at)!));
      const gives = stage.clientHeight + parseFloat(signs!.marginBottom) + parseFloat(drawer!.marginTop) - parseFloat(css.scrollMarginBottom);
      setHeld(css.position === 'sticky' && gives > 8 && -section.current!.getBoundingClientRect().top >= gives);
    };
    look();
    window.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    return () => { window.removeEventListener('scroll', look); window.removeEventListener('resize', look); };
  }, [section]);
  return held;
}

/** The drawer that is open: its name and what is worn from it, its colours, the child's own things, those still to be won. */
function Drawer({ open, closet, look, gifts, owns, data, locale, s, past, pick, pickSet, pickStance, onPaint, turner, trying, onTry }: {
  open: OpenId; closet: Closet; look: Look; gifts: readonly Won[]; owns: ReturnType<typeof ownedBy>; data: GamificationData; locale: Locale; s: ProfileStrings; past: readonly Look[];
  pick(key: string): void; pickSet(id: string): void; pickStance(id: string): void; onPaint(id: string): void; turner: ReactNode; trying: string | null; onTry(key: string, byKeys: boolean): void;
}) {
  const w = closet.WARDROBE;
  const { shop } = SHELL_STRINGS[locale];
  const shown = useShown(look, open, w);
  const { pieces, tints } = look;
  // the figure on a stance's key: everything it wears, and the same object from one stance to the next
  const posed = useMemo<Look>(() => ({ pieces, tints, stance: 'idle' }), [pieces, tints]);
  const sets = useMemo(() => w.outfits.map((o) => dressIn({ ...shown, pieces: { ...shown.pieces, hair: pieces.hair } }, o, w)), [w, shown, pieces.hair]);
  const title = (worn?: string) => (
    <h2 className="flex flex-wrap items-baseline gap-x-2 text-body leading-tight font-black text-heading short:sr-only [@media(max-height:600px)]:sr-only">{s.signs.names[open]}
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
  const locked = w.drawers[open].filter((p) => !owns(open, p) && canCome(p));
  const toWin = locked.filter((p) => !('gems' in p.need!));
  const forGems = locked.filter((p) => 'gems' in p.need! && !isWish(p));
  const wishes = locked.filter(isWish);
  const purse = <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-2.5 text-small font-black text-heading tabular-nums [&_svg]:size-5"><GemIcon aria-hidden /><span aria-hidden>{formatCount(data.gems, locale)}</span><span className="sr-only">{shop.gems(data.gems)}</span></span>;
  const tint = TINT_OF[open];
  const worn = w.drawers[open].find((p) => p.id === pieces[open]);
  const isNew = new Set(gifts.map(({ drawer, piece }) => pieceKey(drawer, piece.id)));
  return (
    <>
      {title(worn?.name[locale] ?? s.none[open])}
      {tint && <Colours label={s.colour} colours={w.colours(tint, look)} chosen={tints[tint]} locale={locale} asleep={open !== 'kind' && !worn?.tinted} onPaint={onPaint} />}
      <Choice label={s.signs.names[open]} className={SHELF}>
        {mayBeEmpty(open, pieces.kind) && <NoneKey id={pieceKey(open, NONE)} name={s.none[open] ?? ''} on={!worn} onPick={pick} />}
        {own.map((p) => (
          <PieceKey key={p.id} closet={closet} drawer={open} piece={p} shown={shown} locale={locale} on={p.id === worn?.id} onPick={pick}
            body={open === 'kind' ? putOn(look, 'kind', p.id, w, past).tints.body : undefined} fresh={isNew.has(pieceKey(open, p.id)) ? s.fresh : undefined} />
        ))}
      </Choice>
      {toWin.length > 0 && <ToCome title={s.toWin}>{toWin.map((p) => <LockedKey key={p.id} closet={closet} drawer={open} piece={p} shown={shown} locale={locale} s={s} {...wayTo(p.need!, data)} />)}</ToCome>}
      {forGems.length > 0 && (
        <ToCome title={s.forGems} aside={purse}>
          {forGems.map((p) => <GemKey key={p.id} closet={closet} drawer={open} piece={p} shown={shown} locale={locale} price={shop.price(wayTo(p.need!, data).of)} on={trying === pieceKey(open, p.id)} onTry={onTry} />)}
        </ToCome>
      )}
      {wishes.length > 0 && (
        <section aria-label={s.wish.title} className="grid grid-cols-[minmax(0,1fr)] gap-2.5 pt-1">
          <div className="flex max-w-md items-center justify-between gap-2"><h3 className="text-small font-extrabold text-muted-foreground">{s.wish.title}</h3>{!forGems.length && purse}</div>
          {wishes.map((p) => <WishKey key={p.id} closet={closet} drawer={open} piece={p} shown={shown} locale={locale} s={s} {...wayTo(p.need!, data)} price={shop.price(wayTo(p.need!, data).of)} on={trying === pieceKey(open, p.id)} onTry={onTry} />)}
        </section>
      )}
    </>
  );
}
