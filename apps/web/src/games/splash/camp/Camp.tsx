import { useRef, useState, type RefObject } from 'react';
import { ArrowRight, Check, Droplet, Lock } from 'lucide-react';
import { Button, Character, SegmentedControl, SegmentedControlItem, cn } from '@poiana/ui';
import { useKeepFocus } from '../../kit/keepFocus';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { HERO_NAMES, ITEM_NAMES } from '../engine/names';
import { BRANCHES, HEROES, HERO_IDS, ITEMS, ITEM_IDS, MAX_TIER, SLOTS, TREE, campWaits, hasTalent, heroOpen, owns, readSave, tierPrice, type ItemId, type Save } from '../engine/save';
import { SLOT_NAMES, buyItem, buyTalent, buyTier, pickHero, talentNext, talentPrice, wear } from '../engine/shop';
import { Art } from '../ui/Art';
import { Mirror } from './Mirror';
import { drawItem } from './itemArt';
import { CAMP_STRINGS, type CampStrings } from './strings';
import { useTill } from '../../kit/till';

const GAME_ID = 'stropii';
type Tab = 'hero' | 'gear' | 'talents' | 'shop';

/** One press buys once: a double tap, or a key held down, does not pay for the next tier as well. */
interface Press { key: string; at: number }
function once(last: RefObject<Press>, key: string, buy: () => void): void {
  const at = performance.now();
  const again = last.current.key === key && at - last.current.at < 500;
  last.current = { key, at };
  if (!again) buy();
}

const ROW = 'flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-3';
/** A trail's number along the path as its place and its number in it. */
const place = (stage: number): [number, number] => [Math.floor((stage - 1) / 8) + 1, ((stage - 1) % 8) + 1];

/** A price's key: the drops it costs, and under it how many are still missing when there are too few. */
function Pay({ t, save, price, label, onPay }: { t: CampStrings; save: Save; price: number; label: string; onPay(): void }) {
  const short = price > save.coins;
  return (
    <div className="grid shrink-0 justify-items-end gap-1">
      <Button type="button" size="sm" variant={short ? 'neutral' : 'primary'} disabled={short} aria-label={label} leading={<Droplet aria-hidden className="fill-current" />} onClick={onPay}>
        {t.price(price)}
      </Button>
      {short && <p className="text-caption font-bold text-muted-foreground">{t.missing(price - save.coins)}</p>}
    </div>
  );
}

const itemArt = (id: ItemId, size = 48) => <Art size={size} className="rounded-xl bg-info-soft" draw={(ctx, s, pal) => drawItem(ctx, id, s * 0.8, pal)} />;

/**
 * The camp (D-198): who walks the trail, the gear in its four slots, the tree of talents and the shop. Real controls,
 * the same on the game's page and in the start panel's dialog. Everything is paid for with drops gathered in play,
 * each price shown before buying; a piece of gear that is not for sale says which trail's first finish brings it.
 * There is no other coin, nothing unknown to open and nothing to wait for. `purse` off where the drops kept are
 * already shown beside it (the card on the game's page).
 */
export function Camp({ locale, purse = true }: { locale: Locale; purse?: boolean }) {
  const t = CAMP_STRINGS[locale];
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  useTill(save.coins);
  // (with drops for a tier or a talent, that is what the child came for)
  const [tab, setTab] = useState<Tab>(() => campWaits(save) ?? 'hero');
  const [said, setSaid] = useState('');
  // (goes up with each thing bought or put on, by its slot: the hero beside it hops)
  const [beat, setBeat] = useState<{ slot: string; n: number }>({ slot: '', n: 0 });
  const hop = (slot: string) => setBeat((b) => ({ slot, n: b.n + 1 }));
  const beatOf = (slot: string): number => (beat.slot === slot ? beat.n : 0);
  const keep = useKeepFocus();
  const last = useRef<Press>({ key: '', at: 0 });
  const how = (id: ItemId): string => {
    const d = ITEMS[id];
    return d.stage ? t.comesAt(...place(d.stage)) : d.price ? t.inShop(d.price) : '';
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 break-words" data-camp {...keep}>
      {purse && (
        <p className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-info-soft px-3 py-1 text-small font-extrabold tabular-nums text-info-text [&_svg]:size-4 [&_svg]:fill-current">
          <Droplet aria-hidden /> {t.drops(save.coins)}
        </p>
      )}
      <SegmentedControl size="lg" block className="flex-wrap" value={tab} onValueChange={(v) => { if (v) setTab(v as Tab); }} aria-label={t.tabs.label}>
        {(['hero', 'gear', 'talents', 'shop'] as const).map((id) => <SegmentedControlItem key={id} value={id} className={cn(id === 'hero' ? 'min-w-11' : 'min-w-fit', 'flex-auto px-0.5 text-caption max-[359px]:tracking-tighter sm:px-1 sm:text-small')}>{t.tabs[id]}</SegmentedControlItem>)}
      </SegmentedControl>

      {tab === 'hero' && (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {HERO_IDS.map((id) => {
            const name = HERO_NAMES[id][locale];
            const open = heroOpen(save, id);
            const on = save.hero === id;
            return (
              <li key={id} className={cn(ROW, 'max-[19rem]:flex-wrap', on && 'border-blue-300 bg-info-soft', !open && 'bg-muted')}>
                <div className={cn('shrink-0', !open && 'opacity-45 grayscale')}><Character who={id} pose={on ? 'wave' : 'idle'} size={64} shadow={false} aria-hidden /></div>
                <div className="min-w-0 flex-1 max-[19rem]:basis-full">
                  <h3 className="text-body font-black text-heading">{name}</h3>
                  <p className="text-small font-bold text-muted-foreground">{t.hero[id]}</p>
                  {!open && <p className="mt-1 inline-flex items-center gap-1 text-caption font-extrabold text-muted-foreground [&_svg]:size-3.5 [&_svg]:stroke-[3]"><Lock aria-hidden />{t.opensAt(...place(HEROES[id].opens))}</p>}
                  {on && <p className="mt-1 inline-flex items-center gap-1 text-caption font-extrabold text-info-text [&_svg]:size-3.5 [&_svg]:stroke-[3]"><Check aria-hidden />{t.inUse}</p>}
                </div>
                {open && !on && <Button type="button" variant="secondary" size="sm" aria-label={t.choose(name)} onClick={() => setSave((s) => pickHero(s, id))}><Check aria-hidden /></Button>}
              </li>
            );
          })}
        </ul>
      )}

      {tab === 'gear' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <p className="text-small font-bold text-muted-foreground">{t.dropsAbout}</p>
          {SLOTS.map((slot) => {
            const tier = save.tiers[slot];
            const price = tierPrice(save, slot);
            const name = SLOT_NAMES[slot][locale];
            return (
              <section key={slot} className="grid grid-cols-[minmax(0,1fr)] gap-2" aria-label={name}>
                <div className="flex flex-wrap items-center gap-3">
                  <Mirror save={save} beat={beatOf(slot)} />
                  <div className="min-w-0 flex-1 basis-40">
                    <h3 className="flex flex-wrap items-center gap-x-2 text-body font-black text-heading">
                      {name}
                      <span className="inline-flex gap-0.5" role="img" aria-label={t.tier(tier, MAX_TIER)}>
                        {Array.from({ length: MAX_TIER }, (_, i) => <span key={i} className={cn('size-2.5 rounded-full', i < tier ? 'bg-gold-500' : 'bg-border')} />)}
                      </span>
                    </h3>
                    <p className="text-small font-bold text-muted-foreground">{t.tierGives[slot]}</p>
                  </div>
                  {price === null ? <p className="text-small font-extrabold text-muted-foreground">{t.full}</p> : (
                    <Pay t={t} save={save} price={price} label={t.raise(name, price)}
                      onPay={() => once(last, slot, () => setSave((s) => { const next = buyTier(s, slot); if (next) { setSaid(t.raised(name, next.tiers[slot])); hop(slot); } return next ?? s; }))} />
                  )}
                </div>
                <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
                  {ITEM_IDS.filter((id) => ITEMS[id].slot === slot).map((id) => {
                    const has = owns(save, id);
                    const on = save.gear[slot] === id;
                    const item = ITEM_NAMES[id][locale];
                    return (
                      <li key={id} className={cn(ROW, 'p-2 max-[19rem]:flex-wrap', on && 'border-blue-300 bg-info-soft', !has && 'bg-muted')}>
                        <div className={cn('shrink-0', !has && 'opacity-45 grayscale')}>{itemArt(id)}</div>
                        <div className="min-w-0 flex-1 max-[19rem]:basis-full">
                          <h4 className="text-small font-black text-heading">{item}</h4>
                          <p className="text-caption font-bold text-muted-foreground">{t.item[id]}</p>
                          {!has && <p className="mt-0.5 inline-flex items-start gap-1 text-caption font-extrabold text-muted-foreground [&_svg]:mt-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:stroke-[3]"><Lock aria-hidden />{how(id)}</p>}
                          {on && <p className="mt-0.5 inline-flex items-center gap-1 text-caption font-extrabold text-info-text [&_svg]:size-3.5 [&_svg]:stroke-[3]"><Check aria-hidden />{t.worn}</p>}
                        </div>
                        {has && !on && <Button type="button" variant="secondary" size="sm" aria-label={t.wear(item)} onClick={() => { setSave((s) => wear(s, id)); hop(slot); }}><Check aria-hidden /></Button>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {tab === 'talents' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <p className="text-small font-bold text-muted-foreground">{t.dropsAbout}</p>
          {BRANCHES.map((b) => (
            <section key={b} aria-label={t.branch[b]} className="grid grid-cols-[minmax(0,1fr)] gap-2">
              <h3 className="text-body font-black text-heading">{t.branch[b]}</h3>
              {/* a branch grows from left to right (downwards on a narrow screen): each talent stands on the one before it */}
              <ol className="grid grid-cols-[minmax(0,1fr)] gap-2 lg:grid-cols-4">
                {TREE[b].map((id, i) => {
                  const has = hasTalent(save, id);
                  const next = talentNext(save, id);
                  const { name, about } = t.talent[id];
                  const price = talentPrice(id);
                  return (
                    <li key={id} className={cn('relative grid content-start gap-1 rounded-2xl border-2 border-border bg-card p-3', has && 'border-success bg-success-soft', !has && !next && 'bg-muted')}>
                      {i > 0 && <ArrowRight aria-hidden className="absolute top-1/2 -left-3.5 hidden size-5 -translate-y-1/2 stroke-[3] text-muted-foreground lg:block" />}
                      <h4 className="text-small font-black text-heading">{name}</h4>
                      <p className="text-caption font-bold text-muted-foreground">{about}</p>
                      {has ? <p className="inline-flex items-center gap-1 text-caption font-extrabold text-success-text [&_svg]:size-3.5 [&_svg]:stroke-[3]"><Check aria-hidden />{t.learnt}</p>
                        : next ? (
                          <div className="justify-self-start">
                            <Pay t={t} save={save} price={price} label={t.learn(name, price)}
                              onPay={() => setSave((s) => { const got = buyTalent(s, id); if (got) setSaid(t.learntNow(name)); return got ?? s; })} />
                          </div>
                        ) : (
                          <div className="grid gap-0.5 text-caption font-extrabold text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:stroke-[3]">
                            <p className="flex items-start gap-1 [&_svg]:mt-0.5"><Lock aria-hidden />{t.after(t.talent[TREE[b][i - 1]!].name)}</p>
                            <p className="flex items-center gap-1"><Droplet aria-hidden className="fill-current" />{t.drops(price)}</p>
                          </div>
                        )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}

      {tab === 'shop' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {/* (it stays in sight over the goods, which pass under the ground it stands on: what is bought is on the hero at once) */}
          <div className="pointer-events-none sticky top-0 z-10 -mx-1 -my-2 bg-card px-1 py-2 short:static">
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-blue-300 bg-info-soft p-2 pr-3">
              <Mirror save={save} beat={beatOf('shop')} />
              <p className="min-w-0 flex-1 text-small font-bold text-foreground">{t.shopAbout}</p>
            </div>
          </div>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
            {ITEM_IDS.filter((id) => ITEMS[id].price !== undefined).map((id) => {
              const item = ITEM_NAMES[id][locale];
              const price = ITEMS[id].price!;
              const has = owns(save, id);
              const on = save.gear[ITEMS[id].slot] === id;
              return (
                <li key={id} className={cn(ROW, 'flex-wrap justify-end', on ? 'border-blue-300 bg-info-soft' : has && 'bg-muted')}>
                  {itemArt(id, 56)}
                  <div className="min-w-0 flex-1 basis-40">
                    <h3 className="text-body font-black text-heading">{item}</h3>
                    {/* (the kind on a line of its own: beside a long name its dot was left hanging at the line's end) */}
                    <p className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase">{SLOT_NAMES[ITEMS[id].slot][locale]}</p>
                    <p className="text-small font-bold text-muted-foreground">{t.item[id]}</p>
                  </div>
                  {on ? <p className="inline-flex items-center gap-1 text-small font-extrabold text-info-text [&_svg]:size-4 [&_svg]:stroke-[3]"><Check aria-hidden />{t.worn}</p>
                    : has ? <Button type="button" variant="secondary" size="sm" aria-label={t.wear(item)} leading={<Check aria-hidden />} onClick={() => { setSave((s) => wear(s, id)); hop('shop'); }}>{t.putOn}</Button> : (
                    <Pay t={t} save={save} price={price} label={t.buy(item, price)}
                      onPay={() => setSave((s) => { const next = buyItem(s, id); if (next) { setSaid(t.bought(item)); hop('shop'); } return next ?? s; })} />
                  )}
                </li>
              );
            })}
          </ul>
          <section className="grid grid-cols-[minmax(0,1fr)] gap-1" aria-label={t.pathTitle}>
            <h3 className="text-body font-black text-heading">{t.pathTitle}</h3>
            <p className="text-small font-bold text-muted-foreground">{t.pathAbout}</p>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-1 sm:grid-cols-2">
              {ITEM_IDS.filter((id) => ITEMS[id].stage !== undefined).sort((a, b) => ITEMS[a].stage! - ITEMS[b].stage!).map((id) => (
                <li key={id} className="flex items-center gap-2 text-small font-bold text-foreground">
                  {itemArt(id, 32)}
                  <span className="min-w-0 flex-1">{ITEM_NAMES[id][locale]} <span className="text-muted-foreground">· {t.at(...place(ITEMS[id].stage!))}</span></span>
                  {owns(save, id) && <Check aria-hidden className="size-4 stroke-[3] text-success-text" />}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  );
}
