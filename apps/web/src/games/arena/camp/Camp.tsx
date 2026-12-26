import { useState } from 'react';
import { Check, Coins, Lock, Plus } from 'lucide-react';
import { Button, SegmentedControl, SegmentedControlItem, StarIcon, TrophyIcon, cn } from '@poiana/ui';
import { useKeepFocus } from '../../kit/keepFocus';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { GEAR, HATS, MAX_LEVEL, SLOT_IDS, TIERS, maxBalance, maxBreath, xpForLevel, type GearItem } from '../engine/data';
import { LEVELS } from '../engine/levels';
import { CHAMPIONS, LEAGUES, nickname, quoted } from '../engine/names';
import { campWaits, cornerOf, fullStats, leagueOf, levelOfSave, ownStats, owns, placePoint, pointsLeft, readSave, starsOf, suggestPoints, whyNotBuy, type Save } from '../engine/save';
import { buyGear, buyHat, redoPoints, redoPrice, wearGear, wearHat, whyNotHat } from '../engine/shop';
import { STAT_IDS } from '../engine/types';
import { drawGear, drawHat, drawPortrait } from '../render/art';
import { Art } from '../ui/Art';
import { Maker } from './Maker';
import { Mirror } from './Mirror';
import { CAMP_STRINGS, type CampStrings } from './strings';
import { useTill } from '../../kit/till';

const GAME_ID = 'turnirul';
type Tab = 'champion' | 'gear' | 'shop' | 'trophies';
const ROW = 'flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-3';
/** The shop's seventh shelf, after the six slots of gear. */
const HAT_SLOT = SLOT_IDS.length;
/** What a hat is shown on: a little sky, so the white ones are seen. */
const HAT_TILE = 'bg-[color-mix(in_oklab,var(--color-blue-400)_38%,var(--color-card))]';
/** A thing on a shelf: on the narrowest phones its price goes under its name. */
const SHELF = 'py-2 max-[379px]:flex-wrap max-[379px]:justify-end';
const H = 'text-caption font-extrabold tracking-wide text-muted-foreground uppercase';

/** What a thing gives, in words: its two stats. */
const gives = (t: CampStrings, g: GearItem): string => t.gives([`+${g.mainBy} ${t.stat[STAT_IDS[g.main]!].name}`, ...(g.sideBy > 0 ? [`+${g.sideBy} ${t.stat[STAT_IDS[g.side]!].name}`] : [])]);

function Purse({ t, save }: { t: CampStrings; save: Save }) {
  return (
    <span data-purse className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-0.5 text-small font-extrabold tabular-nums text-warning-text [&_svg]:size-4">
      <Coins aria-hidden /> {t.coins(save.coins)}
    </span>
  );
}

/** The champion: who it is, its level, its six stats with the points to place, and its look. */
function Champion({ t, locale, save, set, say }: { t: CampStrings; locale: Locale; save: Save; set(next: Save): void; say(text: string): void }) {
  const [look, setLookOpen] = useState(false);
  const level = levelOfSave(save);
  const left = pointsLeft(save);
  const full = fullStats(save);
  const own = ownStats(save);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  const price = redoPrice(save);
  const top = Math.max(12, ...full);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className={cn(ROW, 'flex-wrap bg-info-soft')}>
        <Art size={88} draw={(ctx, size, pal) => drawPortrait(ctx, cornerOf(save).look, size, pal)} />
        <div className="min-w-0 flex-1 basis-28">
          <h3 className="text-body font-black text-heading">{nickname(save.nick[0], save.nick[1])[locale]}</h3>
          <p className="text-small font-bold text-muted-foreground">{t.level(level)} · {t.balance(maxBalance(full))} · {t.breath(maxBreath(full))}</p>
          <p className="text-caption font-bold text-muted-foreground">{level >= MAX_LEVEL ? t.top : t.xp(save.xp - from, to - from)}</p>
          {level < MAX_LEVEL && (
            <span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-card"><span className="block h-full rounded-full bg-blue-400" style={{ width: `${Math.round(((save.xp - from) / Math.max(1, to - from)) * 100)}%` }} /></span>
          )}
        </div>
      </div>
      <p className={cn('text-small font-extrabold', left > 0 ? 'text-success-text' : 'text-muted-foreground')} data-points>{left > 0 ? t.points(left) : t.noPoints}</p>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-2">
        {STAT_IDS.map((id, i) => (
          <li key={id} className={cn(ROW, 'gap-2 py-2')} data-stat={id}>
            <div className="min-w-0 flex-1">
              <h4 className="flex items-baseline justify-between gap-2 text-small font-black text-heading">
                <span>{t.stat[id].name}</span>
                <span className="tabular-nums">{full[i]}</span>
              </h4>
              <span aria-hidden className="my-1 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-green-500" style={{ width: `${Math.round((full[i]! / top) * 100)}%` }} /></span>
              <p className="text-caption leading-snug font-bold text-muted-foreground">
                {t.stat[id].about}{full[i]! > own[i]! && <span className="text-info-text"> ({t.fromGear(full[i]! - own[i]!)})</span>}
              </p>
            </div>
            <Button type="button" variant="secondary" size="icon-sm" aria-label={t.add(t.stat[id].name)} disabled={left <= 0}
              onClick={() => { const next = placePoint(save, i); set(next); say(t.added(t.stat[id].name, fullStats(next)[i]!)); }}><Plus aria-hidden /></Button>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-1">
          <Button type="button" variant="primary" block disabled={left <= 0} onClick={() => { set(suggestPoints(save)); say(t.noPoints); }}>{t.suggest}</Button>
          <p className="text-caption font-bold text-muted-foreground">{t.suggestAbout}</p>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-1">
          <Button type="button" variant="neutral" block className="h-auto min-h-12 py-1 whitespace-normal" disabled={price <= 0 || save.coins < price}
            onClick={() => { const next = redoPoints(save); if (next) { set(next); say(t.redone); } }}>{t.redo(price || 15)}</Button>
          <p className="text-caption font-bold text-muted-foreground">{price > save.coins ? t.why.coins(price - save.coins) : t.redoAbout}</p>
        </div>
      </div>
      <Button type="button" variant="neutral" block aria-expanded={look} onClick={() => setLookOpen((o) => !o)}>{look ? t.look.shut : t.look.open}</Button>
      {look && <Maker t={t} locale={locale} save={save} onChange={set} />}
    </div>
  );
}

/** The gear: the six slots, what is worn in each and what else is owned to put on. */
function Gear({ t, save, set, say }: { t: CampStrings; save: Save; set(next: Save): void; say(text: string): void }) {
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {SLOT_IDS.map((slot, i) => {
        const worn = save.wear[i] ?? -1;
        const mine = GEAR.filter((g) => g.slot === i && owns(save, g.id));
        return (
          <li key={slot} className={cn(ROW, 'flex-wrap')} data-slot={slot}>
            <Art size={48} className={cn('rounded-xl bg-muted', worn < 0 && 'opacity-40 grayscale')} draw={(ctx, size, pal) => drawGear(ctx, i, Math.max(0, worn), size, pal)} />
            <div className="min-w-0 flex-1 basis-40">
              <h3 className={H}>{t.slot[slot]}</h3>
              <p className="text-small font-black text-heading">{t.worn}: {worn >= 0 ? t.item(slot, worn) : t.bare}</p>
              {worn >= 0 && <p className="text-caption font-bold text-muted-foreground">{gives(t, GEAR[i * TIERS + worn]!)}</p>}
              {mine.length === 0 && <p className="text-caption font-bold text-muted-foreground">{t.nothingYet}</p>}
            </div>
            {mine.length > 0 && (
              <div className="flex basis-full flex-wrap gap-1.5">
                {mine.map((g) => (
                  <button key={g.id} type="button" aria-pressed={g.tier === worn} aria-label={g.tier === worn ? t.takeOff(t.item(slot, g.tier)) : t.wear(t.item(slot, g.tier))}
                    className="transition-[scale] duration-150 ease-(--ease-spring) active:scale-95 active:duration-75 grid size-12 place-items-center rounded-xl border-2 border-border bg-card aria-pressed:border-blue-400 aria-pressed:bg-info-soft"
                    onClick={() => { set(wearGear(save, i, g.tier === worn ? -1 : g.tier)); say(g.tier === worn ? `${t.slot[slot]}: ${t.bare}` : `${t.worn}: ${t.item(slot, g.tier)}`); }}>
                    <Art size={36} draw={(ctx, size, pal) => drawGear(ctx, i, g.tier, size, pal)} />
                  </button>
                ))}
              </div>
            )}
          </li>
        );
      })}
      {save.hats.includes('1') && (
        <li className={cn(ROW, 'flex-wrap')} data-slot="hat">
          <Art size={48} className={cn('rounded-xl', HAT_TILE, !save.hat && 'opacity-40 grayscale')} draw={(ctx, size, pal) => drawHat(ctx, HATS[Math.max(0, save.hat - 1)]!.kind, size, pal)} />
          <div className="min-w-0 flex-1 basis-40">
            <h3 className={H}>{t.hats.slot}</h3>
            <p className="text-small font-black text-heading">{t.worn}: {save.hat ? t.hats.name[save.hat - 1] : t.bare}</p>
            <p className="text-caption font-bold text-muted-foreground">{t.hats.about}</p>
          </div>
          <div className="flex basis-full flex-wrap gap-1.5">
            {HATS.filter((h) => save.hats[h.id - 1] === '1').map((h) => {
              const on = h.id === save.hat;
              const name = t.hats.name[h.id - 1]!;
              return (
                <button key={h.id} type="button" aria-pressed={on} aria-label={on ? t.takeOff(name) : t.wear(name)}
                  className="transition-[scale] duration-150 ease-(--ease-spring) active:scale-95 active:duration-75 grid size-12 place-items-center rounded-xl border-2 border-border bg-card aria-pressed:border-blue-400 aria-pressed:bg-info-soft"
                  onClick={() => { set(wearHat(save, on ? 0 : h.id)); say(`${t.hats.slot}: ${on ? t.bare : name}`); }}>
                  <Art size={36} className={cn('rounded-lg', HAT_TILE)} draw={(ctx, size, pal) => drawHat(ctx, h.kind, size, pal)} />
                </button>
              );
            })}
          </div>
        </li>
      )}
    </ul>
  );
}

/** The shelf of hats: the straw hat, then each champion's own; the ones of champions still to be beaten stand in shadow. */
function HatShelf({ t, locale, save, set, say }: { t: CampStrings; locale: Locale; save: Save; set(next: Save): void; say(text: string): void }) {
  // two more than are open, so there is always the next one to see
  const shelf = HATS.filter((h) => h.league <= Math.floor(save.cleared / 8) + 2);
  return (
    <>
      <p className="text-small font-bold text-muted-foreground" data-hats>{t.hats.about}</p>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
        {shelf.map((h) => {
          const why = whyNotHat(save, h);
          const name = t.hats.name[h.id - 1]!;
          return (
            <li key={h.id} className={cn(ROW, SHELF, why === 'owned' && 'bg-success-soft', why === 'champion' && 'bg-muted')} data-hat={h.id}>
              <Art size={52} className={cn('rounded-xl', HAT_TILE, why === 'champion' && 'opacity-60')} draw={(ctx, size, pal) => drawHat(ctx, h.kind, size, pal)} />
              <div className="min-w-0 flex-1 max-[379px]:basis-32">
                <h3 className="text-small font-black text-heading">{name}</h3>
                {why && (
                  <p className={cn('mt-0.5 inline-flex items-center gap-1 text-caption font-extrabold [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:stroke-[3]', why === 'owned' ? 'text-success-text' : 'text-muted-foreground')}>
                    {why === 'owned' ? <Check aria-hidden /> : <Lock aria-hidden />}
                    {why === 'owned' ? t.why.owned : why === 'champion' ? t.hats.champion(CHAMPIONS[h.league - 1]!.name[locale]) : t.why.coins(h.price - save.coins)}
                  </p>
                )}
              </div>
              {why !== 'owned' && (
                <Button type="button" variant={why ? 'neutral' : 'primary'} size="sm" disabled={!!why} aria-label={t.buy(name, h.price)} leading={<Coins aria-hidden />}
                  onClick={() => { const next = buyHat(save, h.id); if (next) { set(next); say(t.bought(name)); } }}>
                  <span className="tabular-nums">{t.price(h.price)}</span>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** The shop: every thing on the shelf so far with what it gives and its price, and the next shelf to come, shut. */
function Shop({ t, locale, save, set, say }: { t: CampStrings; locale: Locale; save: Save; set(next: Save): void; say(text: string): void }) {
  const league = leagueOf(save);
  const [slot, setSlot] = useState(0);
  const shelf = GEAR.filter((g) => g.slot === slot && g.league <= league + 2);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <p className="text-small font-bold text-muted-foreground">{t.shopAbout}</p>
      <div className="grid grid-cols-3 gap-1.5 max-[19rem]:grid-cols-1 sm:grid-cols-7" role="group" aria-label={t.tabs.shop}>
        {SLOT_IDS.map((id, i) => (
          <button key={id} type="button" aria-pressed={slot === i} onClick={() => setSlot(i)}
            className="transition-[scale] duration-150 ease-(--ease-spring) active:scale-95 active:duration-75 grid min-h-12 place-items-center rounded-xl border-2 border-border bg-card px-1 py-1 text-caption leading-tight font-extrabold text-foreground aria-pressed:border-blue-400 aria-pressed:bg-info-soft">
            <Art size={28} draw={(ctx, size, pal) => drawGear(ctx, i, Math.max(0, save.wear[i] ?? 0), size, pal)} />
            <span className="max-w-full truncate">{t.slot[id]}</span>
          </button>
        ))}
        <button type="button" aria-pressed={slot === HAT_SLOT} onClick={() => setSlot(HAT_SLOT)}
          className="transition-[scale] duration-150 ease-(--ease-spring) active:scale-95 active:duration-75 col-span-full sm:col-span-1 grid min-h-12 place-items-center rounded-xl border-2 border-border bg-card px-1 py-1 text-caption leading-tight font-extrabold text-foreground aria-pressed:border-blue-400 aria-pressed:bg-info-soft">
          <Art size={28} draw={(ctx, size, pal) => drawHat(ctx, HATS[0]!.kind, size, pal)} />
          <span className="max-w-full truncate">{t.hats.slot}</span>
        </button>
      </div>
      {slot === HAT_SLOT ? <HatShelf t={t} locale={locale} save={save} set={set} say={say} /> : <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
        {shelf.map((g) => {
          const why = whyNotBuy(save, g);
          const name = t.item(SLOT_IDS[g.slot]!, g.tier);
          const shut = why === 'league';
          return (
            <li key={g.id} className={cn(ROW, SHELF, why === 'owned' && 'bg-success-soft', shut && 'bg-muted')} data-item={g.id}>
              <Art size={44} className={cn(shut && 'opacity-40 grayscale')} draw={(ctx, size, pal) => drawGear(ctx, g.slot, g.tier, size, pal)} />
              <div className="min-w-0 flex-1 max-[379px]:basis-32">
                <h3 className="text-small font-black text-heading">{name}</h3>
                <p className="text-caption font-bold text-muted-foreground">{gives(t, g)}</p>
                {why && (
                  <p className={cn('mt-0.5 inline-flex items-center gap-1 text-caption font-extrabold [&_svg]:size-3.5 [&_svg]:stroke-[3]', why === 'owned' ? 'text-success-text' : 'text-muted-foreground')}>
                    {why === 'owned' ? <Check aria-hidden /> : <Lock aria-hidden />}
                    {why === 'owned' ? t.why.owned : why === 'league' ? t.why.league(g.league) : why === 'level' ? t.why.level(g.level) : t.why.coins(g.price - save.coins)}
                  </p>
                )}
              </div>
              {why !== 'owned' && (
                <Button type="button" variant={why ? 'neutral' : 'primary'} size="sm" disabled={!!why} aria-label={t.buy(name, g.price)} leading={<Coins aria-hidden />}
                  onClick={() => { const next = buyGear(save, g.id); if (next) { set(next); say(t.bought(name)); } }}>
                  <span className="tabular-nums">{t.price(g.price)}</span>
                </Button>
              )}
            </li>
          );
        })}
      </ul>}
    </div>
  );
}

/** The trophies: the twelve leagues, which are won, the champions met, and after the final the whole road match by match. */
function Trophies({ t, locale, save }: { t: CampStrings; locale: Locale; save: Save }) {
  const won = Math.floor(save.cleared / 8);
  const all = save.cleared >= 96;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <p className="inline-flex items-center gap-2 text-small font-extrabold text-heading [&_svg]:size-5"><TrophyIcon /> {t.trophies.won(won)}</p>
      {all && <p className="rounded-2xl bg-warning-soft p-3 text-small font-extrabold text-warning-text" data-road>{t.trophies.all}</p>}
      <ol className="grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-2">
        {LEAGUES.map((league, i) => {
          const first = i * 8 + 1;
          const reached = save.cleared >= i * 8;
          const beaten = save.cleared >= first + 7;
          const met = save.cleared >= first + 6;
          const boss = LEVELS[first + 6]!;
          const champ = CHAMPIONS[i]!;
          let stars = 0;
          for (let k = 0; k < 8; k++) stars += starsOf(save, first + k);
          return (
            <li key={i} className={cn(ROW, 'items-start py-2', beaten && 'border-gold-500 bg-warning-soft', !reached && 'bg-muted')} data-league={i + 1}>
              <div className={cn('shrink-0', !met && 'opacity-30 grayscale')}>
                <Art size={52} draw={(ctx, size, pal) => drawPortrait(ctx, boss.rival.look, size, pal, beaten ? 'cheer' : 'idle')} />
              </div>
              <div className="min-w-0 flex-1 max-[379px]:basis-32">
                <h3 className="text-small font-black text-heading">{t.trophies.league(i + 1)}: {league.title[locale]}</h3>
                {met ? (
                  <p className="text-caption font-bold text-muted-foreground">{t.trophies.champion}: <b className="text-foreground">{champ.name[locale]}</b> · {t.trophies.move}: {champ.sig[locale]}</p>
                ) : (
                  <p className="text-caption font-bold text-muted-foreground">{reached ? t.trophies.unknown : t.trophies.notYet}</p>
                )}
                {beaten && <p className="text-caption font-bold text-muted-foreground italic">{quoted(locale, champ.bye[locale])}</p>}
                {reached && (
                  <p className="mt-0.5 inline-flex flex-wrap items-center gap-1 text-caption font-extrabold tabular-nums text-warning-text [&_svg]:size-3.5">
                    <StarIcon /> {t.trophies.stars(stars, 24)}{beaten && <span className="ml-1 text-success-text">· {t.trophies.beaten}</span>}
                  </p>
                )}
                {(all || beaten) && (
                  <ol className="mt-1 flex flex-wrap gap-1" aria-label={t.trophies.road}>
                    {Array.from({ length: 8 }, (_, k) => {
                      const n = starsOf(save, first + k);
                      return (
                        <li key={k} aria-label={t.trophies.match(k + 1, n)} className="inline-flex h-6 min-w-9 items-center justify-center gap-0.5 rounded-full bg-card px-1.5 text-[0.6875rem] leading-none font-extrabold tabular-nums text-heading">
                          <span aria-hidden>{k + 1}</span><span aria-hidden className="text-warning-text">{'★'.repeat(n)}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * The camp (D-199): the champion with its points and its look, the gear it wears, the shop's shelf and the trophies.
 * The same screens on the game's page and in the dialog over a match's start panel. Everything is paid with the coins
 * won in matches, at the price shown; nothing is random.
 */
export function Camp({ locale, purse = true, first }: { locale: Locale; purse?: boolean; first?: Tab }) {
  const t = CAMP_STRINGS[locale];
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  useTill(save.coins);
  const [tab, setTab] = useState<Tab>(() => first ?? campWaits(save) ?? 'champion');
  const [said, setSaid] = useState('');
  const keep = useKeepFocus();
  // (goes up when something is put on, bought or changed: the champion over the shelves shows it off)
  const [beat, setBeat] = useState(0);
  const set = (next: Save) => {
    if (next.wear.some((tier, i) => tier >= 0 && tier !== save.wear[i]) || (next.hat > 0 && next.hat !== save.hat)) setBeat((n) => n + 1);
    setSave(() => next);
  };
  const left = pointsLeft(save);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 break-words" data-camp={tab} {...keep}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl value={tab} onValueChange={(v) => { if (v) setTab(v as Tab); }} aria-label={t.tabs.label} className="max-w-full flex-wrap">
          <SegmentedControlItem value="champion" className="max-sm:flex-auto max-sm:px-2">{t.tabs.champion}{left > 0 && <span className="ml-1 rounded-full bg-green-500 px-1.5 text-caption font-black text-white tabular-nums" aria-hidden>{left}</span>}</SegmentedControlItem>
          <SegmentedControlItem value="gear" className="max-sm:flex-auto max-sm:px-2">{t.tabs.gear}</SegmentedControlItem>
          <SegmentedControlItem value="shop" className="max-sm:flex-auto max-sm:px-2">{t.tabs.shop}</SegmentedControlItem>
          <SegmentedControlItem value="trophies" className="max-sm:flex-auto max-sm:px-2">{t.tabs.trophies}</SegmentedControlItem>
        </SegmentedControl>
        {purse && <Purse t={t} save={save} />}
      </div>
      {tab === 'champion' && <Champion t={t} locale={locale} save={save} set={set} say={setSaid} />}
      {(tab === 'gear' || tab === 'shop') && (
        // (stays in sight over a long shelf, which passes under the ground it stands on and can still be pressed there; on a
        // phone on its side it would leave the shelf no room, and goes with it)
        <div className="pointer-events-none sticky top-0 z-10 -mx-1 -my-2 grid justify-items-center bg-card px-1 py-2 short:static"><div className="rounded-3xl border-2 border-border bg-info-soft px-3"><Mirror look={cornerOf(save).look} beat={beat} /></div></div>
      )}
      {tab === 'gear' && <Gear t={t} save={save} set={set} say={setSaid} />}
      {tab === 'shop' && <Shop t={t} locale={locale} save={save} set={set} say={setSaid} />}
      {tab === 'trophies' && <Trophies t={t} locale={locale} save={save} />}
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  );
}

/** The maker alone, as it stands before the very first match: it keeps the champion's look in the save as it is chosen. */
export function FirstChampion({ locale }: { locale: Locale }) {
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  return <Maker t={CAMP_STRINGS[locale]} locale={locale} save={save} onChange={(next) => setSave(() => ({ ...next, made: save.made }))} />;
}
