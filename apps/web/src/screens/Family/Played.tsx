import { useState } from 'react';
import type { Locale } from '@poiana/shared';
import { GAMES, type GameMeta } from '@/games/registry';
import { SKIP_AFTER, dayKey, emptyData, parseData, useGamificationStore, type GamificationData } from '@/platform/gamification';
import { HUB_KEY, cleanHubMemory, useHub } from '@/platform/hub/hubStore';
import { useSettings } from '@/platform/settings/settingsStore';
import type { Kid } from '@/platform/storage/family';
import { keyOf, who } from '@/platform/storage/who';
import { activityOf, hubProgress } from '@/screens/Games/progress';
import { GAMES_STRINGS } from '@/screens/Games/strings';
import { Face, nameOf } from './Faces';

const DAY = 86_400_000;
const WORDS: Record<Locale, { title: string; note: string; days: string; tried: string; levels: string; latest: string; areas: string; of: (n: number, all: number) => string; now: string; level: (game: string, unit: string, n: string) => string }> = {
  ro: { title: 'Ce s-a jucat', note: 'Se citește de pe acest dispozitiv. Nu se trimite nimic.', days: 'Zile de joacă, din ultimele 7', tried: 'Jocuri încercate', levels: 'Niveluri terminate', latest: 'Cele mai recente', areas: 'Domenii', of: (n, all) => `${n} din ${all}`, now: 'Exersează acum', level: (game, unit, n) => `${game}, unitatea ${unit}, nivelul ${n}: încercați-l o dată împreună` },
  en: { title: 'What was played', note: 'This is read from this device. Nothing is sent.', days: 'Days of play, of the last 7', tried: 'Games tried', levels: 'Levels finished', latest: 'The latest', areas: 'Areas', of: (n, all) => `${n} of ${all}`, now: 'Practising now', level: (game, unit, n) => `${game}, unit ${unit}, level ${n}: try it once together` },
};

/** What a child's own record says (that of the one on this page from the store, another's from the device); empty when it cannot be read. */
function recordOf(id: string): { data: GamificationData; played: Readonly<Record<string, number>> } {
  if (id === who) return { data: useGamificationStore.getState().data, played: useHub.getState().played };
  const state = (key: string) => (JSON.parse(localStorage.getItem(keyOf(key, id)) ?? '{}') as { state?: { data?: unknown } }).state;
  try { return { data: parseData(state('poiana.gamification.v1')?.data), played: cleanHubMemory(state(HUB_KEY)).played ?? {} }; } catch { return { data: emptyData(), played: {} }; }
}

/** The level a child has been trying for a while (D-274), the one of the game played last: a small child is helped soonest by someone beside them. */
function practising(data: GamificationData, tried: readonly GameMeta[], played: Readonly<Record<string, number>>): { game: GameMeta; unit: string; level: string } | null {
  for (const game of [...tried].sort((a, b) => (played[b.id] ?? 0) - (played[a.id] ?? 0))) {
    for (const [id, l] of Object.entries(data.games[game.id]?.levels ?? {})) {
      const [, unit, level] = /^u(\d+)-(\d+)$/.exec(id) ?? [];
      if (unit && level && !l.completed && (l.tries ?? 0) >= SKIP_AFTER) return { game, unit, level };
    }
  }
  return null;
}

/** The facts of a child's play, with no judgement of them: nothing is asked for, and a week without play is not spoken of. */
export function playedBy(id: string, now: number, locale: Locale) {
  const { data, played } = recordOf(id);
  const tried = GAMES.filter((g) => activityOf(data, g.id) > 0);
  if (!tried.length) return null;
  const w = WORDS[locale];
  const days = Array.from({ length: 7 }, (_, i) => dayKey(now - i * DAY)).filter((d) => (data.xp.byDay[d] ?? 0) > 0).length;
  const stuck = practising(data, tried, played);
  const latest = tried.filter((g) => played[g.id]).sort((a, b) => played[b.id]! - played[a.id]!).slice(0, 3);
  const domains = GAMES_STRINGS[locale].filters.domains;
  return [
    ...(days ? [[w.days, String(days)]] : []),
    [w.tried, w.of(tried.length, GAMES.length)],
    [w.levels, String(tried.reduce((n, g) => n + hubProgress(data, g).done, 0))],
    ...(latest.length ? [[w.latest, latest.map((g) => g.title[locale]).join(', ')]] : []),
    ...(stuck ? [[w.now, w.level(stuck.game.title[locale], stuck.unit, stuck.level)]] : []),
    [w.areas, (Object.keys(domains) as Array<keyof typeof domains>).filter((d) => tried.some((g) => g.facets.domains.includes(d))).map((d) => domains[d]).join(', ')],
  ] as Array<[string, string]>;
}

/** The adults' corner on what the children here have played (D-263): the corner spoke only of accounts. */
export function Played({ kids }: { kids: readonly Kid[] }) {
  const locale = useSettings((s) => s.locale) as Locale;
  const w = WORDS[locale];
  const [now] = useState(() => Date.now());
  const some = kids.map((kid) => ({ kid, facts: playedBy(kid.id, now, locale) })).filter((x) => x.facts);
  if (!some.length) return null;
  return (
    <section aria-labelledby="played-title" data-played="" className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t-2 border-border pt-5">
      <h2 id="played-title" className="text-h3 font-extrabold text-heading">{w.title}</h2>
      {some.map(({ kid, facts }) => (
        <div key={kid.id} className="grid grid-cols-[minmax(0,1fr)] gap-2 rounded-2xl bg-muted p-3">
          <h3 className="flex items-center gap-3 text-body font-extrabold wrap-anywhere text-heading"><Face kid={kid} size={40} className="size-10" />{nameOf(kid, kids, locale)}</h3>
          <dl className="grid grid-cols-[minmax(0,1fr)] gap-1 text-small">
            {facts!.map(([what, value]) => <div key={what} className="flex flex-wrap justify-between gap-x-3"><dt className="text-muted-foreground">{what}</dt><dd className="min-w-0 font-extrabold text-heading">{value}</dd></div>)}
          </dl>
        </div>
      ))}
      <p className="text-caption text-muted-foreground">{w.note}</p>
    </section>
  );
}
