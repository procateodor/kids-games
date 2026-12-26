import { useRef, useState } from 'react';
import { Check, Flame, Feather, Lightbulb, ShieldHalf, Triangle } from 'lucide-react';
import { Button, Character, StarIcon, cn } from '@poiana/ui';
import { LookPicker, useLook } from '../../kit/panels';
import { ART_SHUT, CampTabs, Note, Pay, Purse, ROW, ROW_ON, ROW_SHUT, once, type Press } from '../../kit/camp';
import { useKeepFocus } from '../../kit/keepFocus';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { BEAMS_BY_SKY, MAX_TIER, PARTS, PART_IDS, PILOTS, PILOT_IDS, ROCKETS, ROCKET_IDS, SKIES, type PartId, type PilotId, type RocketId } from '../engine/data';
import { BEAM_NAMES, BOSS_NAMES, CLOUD_NAMES, PILOT_NAMES, ROCKET_NAMES, SKY_NAMES } from '../engine/names';
import { pilotOpen, readSave, rocketOpen, starsOf } from '../engine/save';
import { buyPart, partPrice, partWaits, pickPilot, pickRocket } from '../engine/shop';
import type { CloudKind } from '../engine/types';
import { LOOKS, type PaintId } from '../looks';
import { drawCloud, drawRocket } from '../render/art';
import { drawBackdrop } from '../render/backdrop';
// (the later skies' own horizons give themselves to the backdrop as this loads: the map shows all twelve)
import '../render/backdropFar';
import { drawBoss } from '../render/bossArt';
import { Art } from '../ui/Art';
import { Mirror } from './Mirror';
import { CAMP_STRINGS, type CampStrings } from './strings';
import { useTill } from '../../kit/till';

const GAME_ID = 'paznicii';
type Tab = 'rocket' | 'pilot' | 'parts' | 'map';

const PART_ICON: Record<PartId, React.ReactNode> = {
  nose: <Triangle aria-hidden />, hull: <ShieldHalf aria-hidden />, wings: <Feather aria-hidden />, engine: <Flame aria-hidden />, lamp: <Lightbulb aria-hidden />,
};
const pct = (k: number): number => Math.round(k * 100);
/** A stage's number along the path as its sky and its place in it. */
const place = (stage: number): [number, number] => [Math.floor((stage - 1) / 8) + 1, ((stage - 1) % 8) + 1];

/** What a part gives at a tier, in words. */
function partSays(t: CampStrings, part: PartId, tier: number): string {
  const s = t.stat;
  switch (part) {
    case 'nose': return `${s.power(PARTS.nose.power[tier]!)}${tier ? `, ${s.strength(pct(PARTS.nose.strength[tier]! - 1))}` : ''}`;
    case 'hull': return s.bubbles(PARTS.hull.bubbles[tier]!);
    case 'wings': return s.magnet(PARTS.wings.magnet[tier]!);
    case 'engine': return s.speed(pct(PARTS.engine.speed[tier]! / PARTS.engine.speed[0]!));
    default: return `${s.flashes(PARTS.lamp.flashes[tier]!)}, ${s.need(PARTS.lamp.need[tier]!)}`;
  }
}

function Choice({ on, open, name, about, locked, pick, onPick, children }: {
  on: boolean; open: boolean; name: string; about: string; locked: string; pick: string; onPick(): void; children: React.ReactNode;
}) {
  return (
    <li className={cn(ROW, 'max-[19rem]:flex-wrap', on && ROW_ON, !open && ROW_SHUT)}>
      <div className={cn('shrink-0', !open && ART_SHUT)}>{children}</div>
      <div className="min-w-0 flex-1 max-[19rem]:basis-full">
        <h3 className="text-body font-black text-heading">{name}</h3>
        <p className="text-small font-bold text-muted-foreground">{about}</p>
        {!open && <Note is="shut">{locked}</Note>}
        {on && <Note is="on">{pick}</Note>}
      </div>
      {open && !on && <Button type="button" variant="secondary" size="sm" aria-label={pick} onClick={onPick}><Check aria-hidden /></Button>}
    </li>
  );
}

/**
 * The camp (D-200): the rocket and its paint, the pilot, the hangar's parts and the map of the twelve skies. Real
 * controls, the same on the game's page and in the start panel's dialog. Everything is paid for with raindrops
 * gathered in play, each price shown before buying; there is no other coin and nothing to wait for. `purse` off
 * where the raindrops kept are already shown beside it (the card on the game's page).
 */
export function Camp({ locale, purse = true }: { locale: Locale; purse?: boolean }) {
  const t = CAMP_STRINGS[locale];
  const [save, setSave] = useGameSave(GAME_ID, readSave);
  useTill(save.drops);
  const looks = useLook(GAME_ID, LOOKS);
  const paint = looks.look as PaintId;
  // (with drops for a part, the parts are what the child came for)
  const [tab, setTab] = useState<Tab>(() => (partWaits(save) ? 'parts' : 'rocket'));
  const [said, setSaid] = useState('');
  // (goes up with each part bought: the rocket over the list takes a turn with it on)
  const [beat, setBeat] = useState(0);
  const keep = useKeepFocus();
  const last = useRef<Press>({ key: '', at: 0 });
  const rocketArt = (id: RocketId, p: PaintId, pilot: PilotId, size: number) => (
    <Art size={size} draw={(ctx, s, pal) => drawRocket(ctx, id, pal.paint[p], pilot, s * 0.72, pal, 0, save.parts)} />
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 break-words" data-camp {...keep}>
      {purse && <Purse of="drops">{t.drops(save.drops)}</Purse>}
      <CampTabs value={tab} onPick={setTab} label={t.tabs.label} tabs={(['rocket', 'pilot', 'parts', 'map'] as const).map((id) => [id, t.tabs[id]] as const)} />

      {tab === 'rocket' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
            {ROCKET_IDS.map((id) => {
              const name = ROCKET_NAMES[id][locale];
              return (
                <Choice key={id} on={save.rocket === id} open={rocketOpen(save, id)} name={name} about={t.rocket[id]}
                  locked={t.opensAt(...place(ROCKETS[id].opens))} pick={save.rocket === id ? t.inUse : t.choose(name)} onPick={() => setSave((s) => pickRocket(s, id))}>
                  {rocketArt(id, paint, save.pilot, 64)}
                </Choice>
              );
            })}
          </ul>
          <LookPicker title={t.paints} locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars}
            swatch={(id) => rocketArt(save.rocket, id as PaintId, save.pilot, 36)} locked={t.paintLocked} onPick={looks.pick} />
        </div>
      )}

      {tab === 'pilot' && (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {PILOT_IDS.map((id) => {
            const name = PILOT_NAMES[id][locale];
            return (
              <Choice key={id} on={save.pilot === id} open={pilotOpen(save, id)} name={name} about={t.pilot[id]}
                locked={t.opensAt(...place(PILOTS[id].opens))} pick={save.pilot === id ? t.inUse : t.choose(name)} onPick={() => setSave((s) => pickPilot(s, id))}>
                <Character who={id} pose={save.pilot === id ? 'wave' : 'idle'} size={64} shadow={false} aria-hidden />
              </Choice>
            );
          })}
        </ul>
      )}

      {tab === 'parts' && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {/* (stays in sight over the list, which passes under the ground it stands on and whose keys can still be pressed
              there; on a phone on its side it would leave the list no room, and goes with it) */}
          <div className="sticky top-0 z-10 -mx-1 -my-2 grid justify-items-center bg-card px-1 py-2 short:static"><div className="rounded-3xl border-2 border-border bg-info-soft px-3"><Mirror rocket={save.rocket} paint={paint} pilot={save.pilot} parts={save.parts} beat={beat} /></div></div>
          <p className="text-small font-bold text-muted-foreground">{t.dropsAbout}</p>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
            {PART_IDS.map((id) => {
              const tier = save.parts[id];
              const price = partPrice(save, id);
              const name = t.part[id].name;
              return (
                <li key={id} className={cn(ROW, 'flex-wrap')}>
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-info-soft text-info-text [&_svg]:size-6 [&_svg]:stroke-[2.5]">{PART_ICON[id]}</span>
                  <div className="min-w-0 flex-1 basis-40">
                    <h3 className="flex flex-wrap items-center gap-x-2 text-body font-black text-heading">
                      {name}
                      <span className="inline-flex gap-0.5" role="img" aria-label={t.tier(tier, MAX_TIER)}>
                        {Array.from({ length: MAX_TIER }, (_, i) => <span key={i} className={cn('size-2.5 rounded-full', i < tier ? 'bg-gold-500' : 'bg-border')} />)}
                      </span>
                    </h3>
                    <p className="text-small font-bold text-muted-foreground">{t.part[id].about}</p>
                    <p className="text-small font-bold text-foreground">{t.now}: {partSays(t, id, tier)}</p>
                    {price !== null && <p className="text-small font-bold text-success-text">{t.next}: {partSays(t, id, tier + 1)}</p>}
                  </div>
                  {price === null ? <p className="text-small font-extrabold text-muted-foreground">{t.full}</p> : (
                    <Pay of="drops" price={price} have={save.drops} label={t.buy(name, price)} missing={t.missing}
                      onPay={() => once(last, id, () => setSave((s) => { const next = buyPart(s, id); if (next) { setSaid(t.bought(name, next.parts[id])); setBeat((n) => n + 1); } return next ?? s; }))} />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {tab === 'map' && (
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {SKY_NAMES.map((sky, i) => {
            const reached = save.cleared >= i * 8;
            let stars = 0;
            let done = 0;
            for (let k = 1; k <= 8; k++) { const n = starsOf(save, i * 8 + k); stars += n; if (n) done++; }
            const fresh = SKIES[i]!.clouds.slice(0, 2).filter((k) => !SKIES.slice(0, i).some((s) => s.clouds.includes(k))) as Exclude<CloudKind, 'boss'>[];
            const beams = BEAMS_BY_SKY[Math.min(i, BEAMS_BY_SKY.length - 1)]!.filter((b) => i === 0 || !BEAMS_BY_SKY[Math.min(i - 1, BEAMS_BY_SKY.length - 1)]!.includes(b));
            const opened = [...ROCKET_IDS.filter((r) => ROCKETS[r].opens > i * 8 && ROCKETS[r].opens <= i * 8 + 8).map((r) => ROCKET_NAMES[r][locale]),
              ...PILOT_IDS.filter((p) => PILOTS[p].opens > i * 8 && PILOTS[p].opens <= i * 8 + 8).map((p) => PILOT_NAMES[p][locale])];
            return (
              <li key={i} className={cn(ROW, 'items-start max-[19rem]:flex-wrap', !reached && ROW_SHUT)}>
                <div className={cn('shrink-0 overflow-hidden rounded-xl', !reached && ART_SHUT)}>
                  <Art size={64} draw={(ctx, s, pal) => {
                    drawBackdrop(ctx, i, pal, { l: -s / 2, t: -s / 2, r: s / 2, b: s / 2 }, s / 9, 3, 0);
                    ctx.translate(0, -s * 0.08);
                    drawBoss(ctx, i, s * 0.2, done === 8 ? 1 : 0, pal);
                  }} />
                </div>
                <div className="min-w-0 flex-1 max-[19rem]:basis-full">
                  <h3 className="text-body font-black text-heading"><span className="text-muted-foreground">{t.map.sky(i + 1)}.</span> {sky.title[locale]}</h3>
                  {reached ? (
                    <>
                      <p className="flex flex-wrap items-center gap-x-3 text-small font-extrabold text-foreground [&_svg]:size-4">
                        <span className="inline-flex items-center gap-1"><StarIcon /> {t.map.stars(stars, 24)}</span>
                        <span>{t.map.stages(done, 8)}</span>
                      </p>
                      <dl className="mt-1 grid gap-0.5 text-small font-bold text-muted-foreground">
                        {fresh.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-1.5"><dt>{t.map.clouds}:</dt>
                            {fresh.map((k) => <dd key={k} className="inline-flex items-center gap-1 text-foreground"><Art size={24} draw={(ctx, s, pal) => drawCloud(ctx, k, s * 0.25, 0, pal)} />{CLOUD_NAMES[k][locale]}</dd>)}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-x-1.5"><dt>{t.map.boss}:</dt><dd className="text-foreground">{BOSS_NAMES[i]![locale]}</dd></div>
                        {beams.length > 0 && <div className="flex flex-wrap gap-x-1.5"><dt>{t.map.beams}:</dt><dd className="text-foreground">{beams.map((b) => BEAM_NAMES[b][locale]).join(', ')}</dd></div>}
                        {opened.length > 0 && <div className="flex flex-wrap gap-x-1.5"><dt>{t.map.opens}:</dt><dd className="text-foreground">{opened.join(', ')}</dd></div>}
                      </dl>
                    </>
                  ) : <Note is="shut">{t.map.notYet}</Note>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  );
}
