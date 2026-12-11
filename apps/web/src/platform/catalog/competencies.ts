import { getCompetency, sources } from '@/platform/curriculum/registry';
import type { LevelIndexEntry } from './types';

export interface CompetencyOption {
  ref: string; code: string; text: string | null; gloss: string | null; sourceTitle: string; sourceId: string;
  levels: number[]; levelCount: number; alignment: 'direct' | 'proposed';
}

/** One option per competence referenced by the given levels; `direct` when any linking level is direct. */
export function competencyOptions(levels: LevelIndexEntry[]): CompetencyOption[] {
  const map = new Map<string, CompetencyOption>();
  for (const l of levels) for (const c of l.competencies) {
    const reg = getCompetency(c.ref);
    const src = sources.find((s) => s.id === reg?.source);
    const o = map.get(c.ref) ?? {
      ref: c.ref, code: reg?.code ?? c.ref, text: reg?.text ?? null, gloss: reg?.glossEn ?? null, sourceTitle: src?.title ?? '', sourceId: src?.id ?? '',
      levels: [], levelCount: 0, alignment: 'proposed' as const,
    };
    o.levels.push(l.order);
    o.levelCount++;
    if (c.alignment === 'direct') o.alignment = 'direct';
    map.set(c.ref, o);
  }
  return [...map.values()].sort((a, b) => a.ref.localeCompare(b.ref));
}

/** „1–8” or „9, 11” for a list of level orders. */
export function rangeText(orders: number[]): string {
  const s = [...new Set(orders)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j]! + 1) j++;
    parts.push(j > i ? `${s[i]}–${s[j]}` : String(s[i]));
    i = j;
  }
  return parts.join(', ');
}
