import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Award, Check, ChevronLeft, Coins, Lock, Sparkles } from 'lucide-react';
import { Button, Character, SegmentedControl, SegmentedControlItem, StarIcon, cn } from '@poiana/ui';
import { useKeepFocus } from '../../kit/keepFocus';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { HEROES, HERO_IDS, JOINS, MAX_LEVEL, MAX_STARS, MAX_TIER, PER_TIER, POOL, ROLES, STARS_PER_CHOICE, TALENT_PRICES, heroPower, heroStats, talentTier } from '../engine/data';
import { teamWaits } from '../engine/advice';
import { LEVELS, stageNumber } from '../engine/levels';
import { FAMILY_NAMES, HERO_NAMES, ROLE_NAMES, SPECIAL_NAMES, UNIT_NAMES } from '../engine/names';
import { buyGear, buyLevel, choicesDue, clearedCount, gearPrice, hasTalent, nextLevelPrice, ownedIds, owns, raiseStar, readSave, roadLevel, starPrice, starsOf, talentOpen, teamOf, totalStars, type Save } from '../engine/save';
import { buyTalent, chooseHero, nextChoiceAt, offer } from '../engine/shop';
import type { HeroId } from '../engine/types';
import { isFriend } from '../render/art';
import { drawGear } from '../render/gearArt';
import { STRINGS } from '../strings';
import { Art, HeroArt } from '../ui/Art';
import { FAM_TEXT, FamSign, FamilyWheel } from '../ui/Family';
import { Mirror } from './Mirror';
import { HERO_WHAT, CAMP, GEAR_NAMES, ROLES_PLURAL, ROLE_MOVE, SPECIAL_ABOUT, TALENTS, TALENT_PATHS, TIER_NAMES, TRAIT_ABOUT, TRICK_MOVE, type CampStrings } from './strings';
import { useTill } from '../../kit/till';

const GAME_ID = 'eroii';
type Tab = 'team' | 'gear' | 'shop';

/** One press buys once: a double tap, or a key held down, does not pay for the next tier as well. */
interface Press { key: string; at: number }
function once(last: RefObject<Press>, key: string, buy: () => void): void {
  const at = performance.now();
  const again = last.current.key === key && at - last.current.at < 500;
  last.current = { key, at };
  if (!again) buy();
}

/** With the reader's text twice as large, on a phone: a key's words wrap and the key grows. */
const WRAPS = 'max-[19rem]:h-auto max-[19rem]:min-h-10 max-[19rem]:max-w-full max-[19rem]:shrink max-[19rem]:px-3 max-[19rem]:py-2 max-[19rem]:whitespace-normal';
const ROW = 'rounded-2xl border-2 border-border bg-card p-3';
const HEAD = 'text-caption font-extrabold tracking-wide text-muted-foreground uppercase';
/** What a special does, without its name where the words begin with it (the name stands above). */
function specialAbout(id: HeroId, locale: Locale): string {
  const name = `${SPECIAL_NAMES[id][locale]}: `;
  const about = SPECIAL_ABOUT[id][locale];
  return about.startsWith(name) ? about.charAt(name.length).toUpperCase() + about.slice(name.length + 1) : about;
}
const gearName = (slot: number, tier: number, locale: Locale): string => `${GEAR_NAMES[slot]![locale]} ${TIER_NAMES[tier - 1]![locale]}`;

/** A hero's stars of friendship: five places, as many gold as it has. */
function Stars({ n, label }: { n: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="inline-flex gap-0.5 align-middle [&_svg]:size-4">
      {Array.from({ length: MAX_STARS }, (_, i) => <StarIcon key={i} empty={i >= n} />)}
    </span>
  );
}

/** A price in coins with its key: the key is there only when the coins are; otherwise what is missing is said. */
function Pay({ c, price, have, label, verb, points = false, onBuy }: { c: CampStrings; price: number; have: number; label: string; verb?: string; points?: boolean; onBuy(): void }) {
  const short = price > have;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className={cn('inline-flex items-center gap-1 text-small font-extrabold tabular-nums [&_svg]:size-4', points ? 'text-purple-700 dark:text-purple-200' : 'text-gold-700 dark:text-gold-500')}>
        {points ? <Sparkles aria-hidden /> : <Coins aria-hidden />}{points ? c.pricePoints(price) : c.price(price)}
      </span>
      {short
        ? <span className="text-caption font-bold text-muted-foreground">{points ? c.shortPoints(price - have) : c.short(price - have)}</span>
        : <Button type="button" variant="primary" size="sm" className={WRAPS} aria-label={label} onClick={onBuy}>{verb ?? c.buy}</Button>}
    </div>
  );
}

/** A role's gear: its picture at the tier it has, the five tiers as a ladder, what it gives, who wears it, and the next tier's price. */
function GearCard({ c, locale, save, slot, onBuy }: { c: CampStrings; locale: Locale; save: Save; slot: number; onBuy(): void }) {
  const role = ROLES[slot]!;
  const tier = save.gear[slot] ?? 0;
  const price = gearPrice(save, slot);
  const worn = ownedIds(save).filter((id) => HEROES[id].role === role).map((id) => HERO_NAMES[id][locale]);
  return (
    <li className={cn(ROW, 'flex flex-wrap items-center gap-3')} data-gear={role}>
      <Mirror hero={ownedIds(save).find((id) => HEROES[id].role === role)} slot={slot} tier={tier} />
      <div className="min-w-0 flex-1 basis-44">
        <h3 className="text-body font-black text-heading">{tier ? gearName(slot, tier, locale) : `${GEAR_NAMES[slot]![locale]}: ${c.gear.none}`}</h3>
        <p className="text-small font-bold text-muted-foreground">{ROLE_NAMES[role][locale]} · {c.gear.tier(tier)} · <b className="text-foreground">{c.gear.effect(ROLES_PLURAL[role][locale], Math.round(tier * PER_TIER * 100))}</b></p>
        <p className="text-caption font-bold text-muted-foreground">{worn.length ? c.gear.worn(worn.join(', ')) : c.gear.nobody}</p>
        <div className="mt-1 flex items-center gap-0.5" aria-hidden>
          {Array.from({ length: MAX_TIER }, (_, i) => (
            <span key={i} className={cn('rounded-lg', i + 1 <= tier ? 'bg-success-soft' : 'opacity-50')}>
              <Art size={28} draw={(ctx, size, pal) => drawGear(ctx, slot, i + 1, size, pal)} />
            </span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
        {price === null
          ? <span className="inline-flex items-center gap-1 text-small font-extrabold text-success-text [&_svg]:size-4 [&_svg]:stroke-[3]"><Check aria-hidden />{c.max}</span>
          : (
            <>
              <span className="text-caption font-bold text-muted-foreground">{c.gear.next(gearName(slot, tier + 1, locale))}</span>
              <Pay c={c} price={price} have={save.coins} label={`${c.buy}: ${gearName(slot, tier + 1, locale)}, ${c.price(price)}`} onBuy={onBuy} />
            </>
          )}
      </div>
    </li>
  );
}

/** A hero's page: who it is, its move, its special, its trait and when that opens, its numbers, and its stars of friendship. */
function HeroPage({ c, locale, save, id, onBack, onRaise }: { c: CampStrings; locale: Locale; save: Save; id: HeroId; onBack(): void; onRaise(): void }) {
  const d = HEROES[id];
  const name = HERO_NAMES[id][locale];
  const mine = owns(save, id);
  const stars = save.heroes[id] ?? 1;
  const team = teamOf(save);
  const stats = heroStats(id, stars, team);
  const badges = save.badges[id] ?? 0;
  const price = starPrice(save, id);
  const open = save.level >= d.traitAt;
  const from = LEVELS.find((l) => l.badge === id && starsOf(save, stageNumber(l.id)) < 3);
  const join = JOINS.indexOf(id);
  return (
    // (Escape from any key inside, as the key back does)
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3" data-hero-page={id} data-pad-step="" onKeyDown={(e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); onBack(); } }}>
      <Button type="button" variant="ghost" size="sm" className="justify-self-start px-2" data-pad-back="" onClick={onBack}><ChevronLeft aria-hidden />{c.team.back}</Button>
      <div className="flex items-center gap-3">
        <div className={cn('shrink-0', !mine && 'opacity-50 grayscale')}>
          {isFriend(id) ? <Character who={id} pose={mine ? 'wave' : 'idle'} size={96} shadow={false} aria-hidden /> : <HeroArt id={id} size={96} />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 tabIndex={-1} className="text-h3 font-black text-heading outline-none">{name} <span className="text-small font-bold text-muted-foreground">· {HERO_WHAT[id][locale]}</span></h3>
          <p className="flex flex-wrap items-center gap-x-2 text-small font-bold text-muted-foreground">
            <span>{c.team.role}: <b className="text-foreground">{ROLE_NAMES[d.role][locale]}</b></span>
            <span className="inline-flex items-center gap-1">{c.team.family}: <FamSign fam={d.fam} className="size-4" /><b className={FAM_TEXT[d.fam]}>{FAMILY_NAMES[d.fam]![locale]}</b></span>
          </p>
          {mine
            ? <p className="text-small font-bold text-muted-foreground">{c.team.pep}: <b className="text-foreground tabular-nums">{stats.max}</b> · {c.team.power}: <b className="text-foreground tabular-nums">{Math.round(heroPower(id, stars, team))}</b></p>
            : <p className="inline-flex items-center gap-1 text-small font-extrabold text-muted-foreground [&_svg]:size-4 [&_svg]:stroke-[3]"><Lock aria-hidden />{join >= 0 ? c.team.joinsAfter(join + 1, UNIT_NAMES[join]![locale]) : c.team.byChoice(STARS_PER_CHOICE)}</p>}
        </div>
      </div>
      <dl className="grid grid-cols-[minmax(0,1fr)] gap-2">
        <div className={ROW}>
          <dt className={HEAD}>{c.team.move}</dt>
          <dd className="text-small font-bold text-foreground">{ROLE_MOVE[d.role][locale]}{TRICK_MOVE[id] ? ` ${TRICK_MOVE[id][locale]}` : ''}</dd>
        </div>
        <div className={ROW}>
          <dt className={HEAD}>{c.team.special}: <span className="text-heading normal-case">{SPECIAL_NAMES[id][locale]}</span></dt>
          <dd className="text-small font-bold text-foreground">{specialAbout(id, locale)}</dd>
        </div>
        <div className={cn(ROW, !open && 'bg-muted')}>
          <dt className={HEAD}>{c.team.trait}</dt>
          <dd className="text-small font-bold text-foreground">{TRAIT_ABOUT[id][locale]}
            <span className={cn('mt-0.5 flex items-center gap-1 text-caption font-extrabold [&_svg]:size-3.5 [&_svg]:stroke-[3]', open ? 'text-success-text' : 'text-muted-foreground')}>
              {open ? <Check aria-hidden /> : <Lock aria-hidden />}{open ? c.team.traitOpen : c.team.traitAt(d.traitAt)}
            </span>
          </dd>
        </div>
      </dl>
      {mine && (
        <div className={cn(ROW, 'grid grid-cols-[minmax(0,1fr)] gap-1')} data-friendship>
          <h4 className={HEAD}>{c.team.friendship}</h4>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small font-bold text-muted-foreground">
            <Stars n={stars} label={c.stars(stars)} />
            <span className="inline-flex items-center gap-1 text-foreground [&_svg]:size-4"><Award aria-hidden />{c.team.badges(badges)}</span>
          </p>
          <p className="text-caption font-bold text-muted-foreground">{c.team.starAbout}</p>
          {price === null
            ? <p className="text-small font-extrabold text-success-text">{c.team.topStars}</p>
            : badges >= price
              ? <Button type="button" variant="primary" size="sm" className={cn(WRAPS, 'justify-self-start')} onClick={onRaise}>{c.team.raise(stars + 1, price)}</Button>
              : <p className="text-small font-bold text-foreground">{c.team.raise(stars + 1, price)}. {c.team.needBadges(price - badges)}</p>}
          <p className="text-caption font-bold text-muted-foreground">{from ? c.team.badgeFrom(from.unit, from.index, from.title[locale]) : c.team.badgeNone}</p>
        </div>
      )}
    </div>
  );
}

/**
 * The camp (D-197): the team (every hero from the first day, with what brings each one, a page for each, and the
 * choice of a friend every twelve stars), the gear of the five roles, and the shop (the team's one level, the gear's
 * tiers, the talents). Real controls, the same on the game's page and in the start panel's dialog. Everything is
 * paid for with what the stages give, each price shown before buying: coins for the level and the gear, the badges a
 * stage names for a hero's stars, and one talent point for each star earned on the road. Nobody joins by chance:
 * a hero comes after a named stage, or is chosen openly from three. Nothing is sold for money, and nothing waits on a
 * clock.
 */
export function Camp({ locale }: { locale: Locale }) {
  const c = CAMP[locale];
  const t = STRINGS[locale];
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  useTill(save.coins + save.sparks + choicesDue(save) + Object.values(save.badges).reduce((n, b) => n + b, 0));
  const [tab, setTab] = useState<Tab>(() => teamWaits(save) ?? 'team');
  const [page, setPage] = useState<HeroId | null>(null);
  const [said, setSaid] = useState('');
  const keep = useKeepFocus();
  // from the roster to a hero's page and back, and to a hero just chosen: the focus and the screen go along (the page
  // opened over the place of a long list, so from its lower rows a child saw what lies under the camp)
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef<{ id: HeroId | null; joined?: boolean } | null>(null);
  const show = (id: HeroId | null) => { turn.current = { id: id ?? page }; setPage(id); };
  useLayoutEffect(() => {
    const to = turn.current;
    turn.current = null;
    const el = to && box.current?.querySelector<HTMLElement>(page ? '[data-hero-page] h3' : `[data-hero="${to.id}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    // (to one who has just joined the screen glides, and only as far as it must)
    el.scrollIntoView?.(to.joined ? { block: 'nearest', behavior: document.documentElement.dataset.reducedMotion === 'true' ? 'auto' : 'smooth' } : { block: 'center' });
  }, [page, save]);
  const last = useRef<Press>({ key: '', at: 0 });
  const stars = totalStars(save);
  const due = choicesDue(save);
  const on = offer(save);
  const nextAt = nextChoiceAt(save);
  const levelPrice = nextLevelPrice(save);
  // the land the child is on, and the level the road itself brings the team to at its end
  const land = Math.min(UNIT_NAMES.length, Math.floor(clearedCount(save) / 8) + 1);
  const road = roadLevel(land * 8);
  const opens = ownedIds(save).filter((id) => HEROES[id].traitAt === save.level + 1).map((id) => HERO_NAMES[id][locale]);

  const gear = (compactTitle?: string) => (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {compactTitle && <h3 className={HEAD}>{compactTitle}</h3>}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {ROLES.map((role, slot) => (
          <GearCard key={role} c={c} locale={locale} save={save} slot={slot}
            onBuy={() => once(last, role, () => { setSave((s) => buyGear(s, slot) ?? s); setSaid(c.gear.got(gearName(slot, (save.gear[slot] ?? 0) + 1, locale))); })} />
        ))}
      </ul>
    </section>
  );

  return (
    <div ref={box} className="grid grid-cols-[minmax(0,1fr)] gap-3 break-words" data-camp {...keep}>
      <p className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-small font-extrabold tabular-nums text-gold-700 dark:text-gold-500 [&_svg]:size-4" data-purse>
          <Coins aria-hidden /> {c.coins(save.coins)}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-small font-extrabold tabular-nums text-heading [&_svg]:size-4 [&_svg]:text-gold-500">
          <StarIcon /> {c.stars(stars)}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-small font-extrabold tabular-nums text-heading">{c.shop.levelNow(save.level)}</span>
      </p>
      <SegmentedControl size="lg" block className="flex-wrap" value={tab} onValueChange={(v) => { if (v) { setTab(v as Tab); setPage(null); } }} aria-label={c.tabs.label}>
        {(['team', 'gear', 'shop'] as const).map((id) => <SegmentedControlItem key={id} value={id} className="min-w-fit flex-auto px-1 text-small">{c.tabs[id]}</SegmentedControlItem>)}
      </SegmentedControl>

      {tab === 'team' && page && (
        <HeroPage c={c} locale={locale} save={save} id={page} onBack={() => show(null)}
          onRaise={() => once(last, page, () => { setSave((s) => raiseStar(s, page) ?? s); setSaid(c.team.raised(HERO_NAMES[page][locale], (save.heroes[page] ?? 1) + 1)); })} />
      )}

      {tab === 'team' && !page && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {due > 0 && on.length > 0 ? (
            <section className="grid grid-cols-[minmax(0,1fr)] gap-2 rounded-2xl border-2 border-success bg-success-soft p-3" data-choice>
              <h3 className="text-body font-black text-success-text">{c.team.choiceTitle}</h3>
              <p className="text-small font-bold text-foreground">{c.team.choiceAbout}</p>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-3">
                {on.map((id) => (
                  <li key={id} className={cn(ROW, 'flex flex-wrap items-center gap-2 sm:flex-col sm:flex-nowrap sm:text-center')}>
                    <HeroArt id={id} size={64} />
                    <div className="min-w-0 flex-1 basis-40 sm:basis-auto">
                      <h4 className="text-body font-black text-heading">{HERO_NAMES[id][locale]}</h4>
                      <p className="flex items-center gap-1 text-caption font-bold text-muted-foreground sm:justify-center"><FamSign fam={HEROES[id].fam} className="size-3.5" />{ROLE_NAMES[HEROES[id].role][locale]} · {FAMILY_NAMES[HEROES[id].fam]![locale]}</p>
                      <p className="text-caption font-bold text-foreground"><b className="text-heading">{SPECIAL_NAMES[id][locale]}.</b> {specialAbout(id, locale)}</p>
                    </div>
                    <Button type="button" variant="primary" size="sm" className={cn(WRAPS, 'w-full sm:w-auto')} onClick={() => once(last, 'choose', () => { turn.current = { id, joined: true }; setSave((s) => chooseHero(s, id) ?? s); setSaid(c.team.chose(HERO_NAMES[id][locale])); })}>{c.team.choose(HERO_NAMES[id][locale])}</Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <p className="text-small font-bold text-muted-foreground" data-next-choice>{nextAt > 0 ? c.team.nextChoice(nextAt, stars) : c.team.noChoice}</p>
          )}
          <section className="grid grid-cols-[minmax(0,1fr)] gap-2">
            <h3 className={HEAD}>{c.team.roster}</h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))] gap-2" data-roster>
              {HERO_IDS.map((id) => {
                const mine = owns(save, id);
                const join = JOINS.indexOf(id);
                const d = HEROES[id];
                return (
                  <li key={id}>
                    <button type="button" data-hero={id} data-mine={mine || undefined}
                      className={cn(ROW, 'pressable flex h-full w-full flex-col items-center gap-0.5 p-2 text-center', !mine && 'bg-muted')} onClick={() => show(id)}>
                      <span className={cn('relative', !mine && 'opacity-45 grayscale')}>
                        <HeroArt id={id} size={56} />
                        <FamSign fam={d.fam} className="absolute top-0 -right-1 size-4" />
                      </span>
                      <span className="text-small leading-tight font-black text-heading">{HERO_NAMES[id][locale]}</span>{' '}
                      <span className="text-caption leading-tight font-bold text-muted-foreground">{ROLE_NAMES[d.role][locale]}</span>{' '}
                      {mine
                        ? <><Stars n={save.heroes[id] ?? 1} label={c.stars(save.heroes[id] ?? 1)} />{' '}<span className="sr-only">{c.team.here}</span></>
                        : <span className="text-caption leading-tight font-bold text-muted-foreground">{join >= 0 ? c.team.joinsAfter(join + 1, UNIT_NAMES[join]![locale]) : POOL.includes(id) ? c.team.byChoice(STARS_PER_CHOICE) : c.team.starter}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className={cn(ROW, 'flex flex-wrap items-center gap-3')} data-families>
            <FamilyWheel locale={locale} title={t.wheel.title} cheers={t.wheel.cheers} className="size-20" />
            <div className="min-w-0 flex-1 basis-48">
              <h3 className={HEAD}>{t.wheel.title}</h3>
              <p className="text-small font-bold text-foreground">{c.team.wheel}</p>
              <h3 className={cn(HEAD, 'mt-1')}>{c.team.bonuses}</h3>
              <ul className="text-small font-bold text-foreground">
                <li>{t.bonus.trio}</li><li>{t.bonus.full}</li><li>{t.bonus.rainbow}</li>
              </ul>
            </div>
          </section>
        </div>
      )}

      {tab === 'gear' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
          <p className="text-small font-bold text-muted-foreground">{c.gear.about}</p>
          {gear()}
        </div>
      )}

      {tab === 'shop' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <p className="text-small font-bold text-muted-foreground">{c.shop.earn}</p>
          <section className={cn(ROW, 'grid grid-cols-[minmax(0,1fr)] gap-1')} data-level>
            <h3 className={HEAD}>{c.shop.level}</h3>
            <p className="text-h3 font-black text-heading tabular-nums">{c.shop.levelNow(save.level)} <span className="text-small font-bold text-muted-foreground">/ {MAX_LEVEL}</span></p>
            <p className="text-small font-bold text-muted-foreground">{c.shop.levelAbout}</p>
            {opens.length > 0 && <p className="text-small font-bold text-foreground">{c.shop.opens(opens.join(', '))}</p>}
            {road > save.level && <p className="text-small font-bold text-muted-foreground" data-road>{c.shop.road(land, road)}</p>}
            {levelPrice === null
              ? <span className="inline-flex items-center gap-1 text-small font-extrabold text-success-text [&_svg]:size-4 [&_svg]:stroke-[3]"><Check aria-hidden />{c.max}</span>
              : <Pay c={c} price={levelPrice} have={save.coins} verb={c.shop.levelUp(save.level + 1)} label={`${c.shop.levelUp(save.level + 1)}, ${c.price(levelPrice)}`} onBuy={() => once(last, 'level', () => { setSave((s) => buyLevel(s) ?? s); setSaid(c.shop.levelGot(save.level + 1)); })} />}
          </section>
          {gear(c.shop.gear)}
          <section className="grid grid-cols-[minmax(0,1fr)] gap-2" data-talents>
            <h3 className={HEAD}>{c.shop.talents}</h3>
            <p className="flex flex-wrap items-center gap-2 text-small font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-super-soft px-3 py-1 font-extrabold tabular-nums text-purple-700 dark:text-purple-200 [&_svg]:size-4" data-points><Sparkles aria-hidden /> {c.points(save.sparks)}</span>
              <span className="min-w-0 flex-1 basis-48">{c.shop.talentsAbout}</span>
            </p>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-2 md:grid-cols-3">
              {TALENT_PATHS.map((path, p) => (
                <section key={p} className="grid content-start gap-1.5">
                  <h4 className="text-small font-black text-heading">{path[locale]}</h4>
                  <ol className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
                    {TALENTS.slice(p * 4, p * 4 + 4).map((talent, k) => {
                      const i = p * 4 + k;
                      const has = hasTalent(save, i);
                      const can = talentOpen(save, i);
                      const price = TALENT_PRICES[talentTier(i)]!;
                      return (
                        <li key={i} className={cn(ROW, 'grid grid-cols-[minmax(0,1fr)] gap-0.5 p-2.5', has && 'border-success bg-success-soft', !has && !can && 'bg-muted')} data-talent={i}>
                          <h5 className="text-small font-black text-heading">{talent.name[locale]}</h5>
                          <p className="text-caption font-bold text-foreground">{talent.about[locale]}</p>
                          {has
                            ? <span className="inline-flex items-center gap-1 text-caption font-extrabold text-success-text [&_svg]:size-3.5 [&_svg]:stroke-[3]"><Check aria-hidden />{c.bought}</span>
                            : can
                              ? <Pay c={c} points price={price} have={save.sparks} label={`${c.buy}: ${talent.name[locale]}, ${c.pricePoints(price)}`} onBuy={() => { setSave((s) => buyTalent(s, i) ?? s); setSaid(c.shop.talentGot(talent.name[locale])); }} />
                              : <span className="inline-flex items-center gap-1 text-caption font-extrabold text-muted-foreground [&_svg]:size-3.5 [&_svg]:stroke-[3]"><Lock aria-hidden />{c.pricePoints(price)} · {c.shop.locked}</span>}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ))}
            </div>
          </section>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  );
}
