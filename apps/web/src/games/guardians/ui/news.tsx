import type { ReactNode } from 'react';
import { Character } from '@poiana/ui';
import { selectGameTotals, selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import { PART_IDS, PILOTS, PILOT_IDS, ROCKETS, ROCKET_IDS } from '../engine/data';
import { PILOT_NAMES, ROCKET_NAMES } from '../engine/names';
import { pilotOpen, rocketOpen, type Save } from '../engine/save';
import { partPrice, partWaits } from '../engine/shop';
import { LOOKS, type PaintId } from '../looks';
import { drawRocket } from '../render/art';
import { Art } from './Art';

/** What a stage won has to tell: a line for its card, and for something new a word over the sky and a small picture. */
export interface News { line: string; call?: string; tile?: { label: string; value: ReactNode } }

const NEAR = 3;
/** Raindrops still missing for a part that a flight or two gather. */
const NEAR_DROPS = 60;

const WORDS = {
  ro: {
    fresh: 'Nou',
    pilot: (n: string) => `Pilot nou: ${n}!`, rocket: (n: string) => `Rachetă nouă: ${n}!`, paint: (n: string) => `Culoare nouă: ${n}!`,
    inHangar: 'Te așteaptă în hangar.',
    toPilot: (n: number, name: string) => (n === 1 ? `Încă o etapă și vine pilotul ${name}.` : `Încă ${roCount(n, 'etapă', 'etape')} până vine pilotul ${name}.`),
    toRocket: (n: number, name: string) => (n === 1 ? `Încă o etapă până la racheta ${name}.` : `Încă ${roCount(n, 'etapă', 'etape')} până la racheta ${name}.`),
    toPaint: (n: number, name: string) => (n === 1 ? `Încă o stea până la culoarea ${name}.` : `Încă ${roCount(n, 'stea', 'stele')} până la culoarea ${name}.`),
    toPart: (n: number) => (n === 1 ? 'Încă un strop până la o piesă nouă.' : `Încă ${roCount(n, 'strop', 'stropi')} până la o piesă nouă.`),
    part: 'Ai destui stropi pentru o piesă nouă în hangar.',
    waits: (n: number) => `Ai ${roCount(n, 'strop', 'stropi')}: în hangar îți poți face racheta mai bună.`,
  },
  en: {
    fresh: 'New',
    pilot: (n: string) => `New pilot: ${n}!`, rocket: (n: string) => `New rocket: ${n}!`, paint: (n: string) => `New paint: ${n}!`,
    inHangar: 'Waiting in the hangar.',
    toPilot: (n: number, name: string) => `${enCount(n, 'more stage', 'more stages')} and ${name} joins as a pilot.`,
    toRocket: (n: number, name: string) => `${enCount(n, 'more stage', 'more stages')} to the rocket ${name}.`,
    toPaint: (n: number, name: string) => `${enCount(n, 'more star', 'more stars')} to the paint ${name}.`,
    toPart: (n: number) => `${enCount(n, 'more raindrop', 'more raindrops')} to a new part.`,
    part: 'You have the raindrops for a new part in the hangar.',
    waits: (n: number) => `You have ${enCount(n, 'raindrop', 'raindrops')}: the hangar can make your rocket better.`,
  },
} as const;

/** What a stage lost says of the hangar while it has a part to give for the drops kept (empty: nothing); the hangar's key has its small sign as long. */
export const waitsLine = (save: Save, locale: Locale): string => (partWaits(save) ? WORDS[locale].waits(save.drops) : '');

/**
 * After a stage won: what is new (a pilot, a rocket, a paint), or else the one thing nearest to look forward to. Asked
 * as the stage ends, before the app has written the result down, so the stars it adds are counted here.
 */
export function newsOf(before: Save, after: Save, levelId: string, got: number, locale: Locale): News | null {
  const w = WORDS[locale];
  const data = useGamificationStore.getState().data;
  const had = selectGameTotals(data, 'paznicii').stars;
  const stars = had + Math.max(0, got - (selectLevelRecord(data, 'paznicii', levelId)?.stars ?? 0));
  const picture = (rocket: Save['rocket'], paint?: PaintId) => ({
    label: w.fresh,
    value: <Art size={36} className="-my-1" draw={(ctx, size, pal) => drawRocket(ctx, rocket, pal.paint[paint ?? 'sun'], after.pilot, size * 0.78, pal, 0, after.parts)} />,
  });

  const pilot = PILOT_IDS.find((id) => !pilotOpen(before, id) && pilotOpen(after, id));
  if (pilot) { const call = w.pilot(PILOT_NAMES[pilot][locale]); return { call, line: `${call} ${w.inHangar}`, tile: { label: w.fresh, value: <Character who={pilot} size={36} shadow={false} className="-my-1" aria-hidden /> } }; }
  const rocket = ROCKET_IDS.find((id) => !rocketOpen(before, id) && rocketOpen(after, id));
  if (rocket) { const call = w.rocket(ROCKET_NAMES[rocket][locale]); return { call, line: `${call} ${w.inHangar}`, tile: picture(rocket) }; }
  const paint = LOOKS.find((l) => l.stars > had && l.stars <= stars);
  if (paint) { const call = w.paint(paint.name[locale]); return { call, line: `${call} ${w.inHangar}`, tile: picture(after.rocket, paint.id) }; }

  const next = [
    ...PILOT_IDS.map((id) => ({ at: PILOTS[id].opens, say: (n: number) => w.toPilot(n, PILOT_NAMES[id][locale]) })),
    ...ROCKET_IDS.map((id) => ({ at: ROCKETS[id].opens, say: (n: number) => w.toRocket(n, ROCKET_NAMES[id][locale]) })),
  ].filter((o) => o.at > after.cleared).sort((a, b) => a.at - b.at)[0];
  const far = next ? next.at - after.cleared : Infinity;
  if (next && far <= NEAR) return { line: next.say(far) };
  // (said once, as the drops first come to enough: the hangar's key keeps its small sign after that)
  if (partWaits(after) && !partWaits(before)) return { line: w.part };
  const missing = Math.min(...PART_IDS.map((id) => (partPrice(after, id) ?? Infinity) - after.drops));
  if (missing > 0 && missing <= NEAR_DROPS) return { line: w.toPart(missing) };
  if (next) return { line: next.say(far) };
  const paintNext = LOOKS.find((l) => l.stars > stars);
  return paintNext ? { line: w.toPaint(paintNext.stars - stars, paintNext.name[locale]) } : null;
}
