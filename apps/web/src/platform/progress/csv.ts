import type { LevelIndexEntry } from '@/platform/catalog/types';
import type { ProgressState } from './types';
import { isDifficult } from './report';

/** The columns of doc 10 §6.2, in order; the header row is translated (`teacher:csv.<column>`), the data is not. */
export const CSV_COLUMNS = [
  'clasa', 'joc', 'nivel', 'titlu_nivel', 'grupa_varsta', 'competente', 'rezolvari', 'incercari', 'reincercari',
  'indicii', 'abandonuri', 'timp_total_sec', 'prima_rezolvare', 'ultima_activitate', 'a_dat_batai_de_cap',
] as const;
export type CsvColumn = (typeof CSV_COLUMNS)[number];

/**
 * Semicolon: the list separator of Romanian-locale Excel and LibreOffice, so the file opens in columns with a double
 * click (doc 13 Phase 10; DECISIONS.md D-045). A field is quoted when it holds the separator, a quote or a line break.
 */
export const CSV_SEPARATOR = ';';
const BOM = '﻿';

export function csvField(value: string | number): string {
  const s = String(value);
  return /[;",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export interface CsvOptions {
  /** Translated header for each column. */
  header: (column: CsvColumn) => string;
  /** Game title in the interface language. */
  gameTitle: (gameId: string) => string;
  /** Level title in the interface language. */
  levelTitle: (level: LevelIndexEntry) => string;
}

/**
 * The report as CSV text, UTF-8 with a byte-order mark (so Excel reads Romanian letters), one row per level with at
 * least one attempt, in catalogue order. Machine formats in every language: ISO dates, plain integers, `da`/`nu`.
 */
export function exportCsv(state: ProgressState, index: LevelIndexEntry[], o: CsvOptions): string {
  const rows: string[] = [CSV_COLUMNS.map((c) => csvField(o.header(c))).join(CSV_SEPARATOR)];
  for (const l of index) {
    const p = state.levels[l.id];
    if (!p || p.totals.attempts < 1) continue;
    const cells: Record<CsvColumn, string | number> = {
      clasa: state.profile.name,
      joc: o.gameTitle(l.gameId),
      nivel: l.order,
      titlu_nivel: o.levelTitle(l),
      grupa_varsta: l.ageBand,
      competente: l.competencies.map((c) => c.ref).join(';'),
      rezolvari: p.completions,
      incercari: p.totals.attempts,
      reincercari: p.totals.retries,
      indicii: p.totals.hintsShown,
      abandonuri: p.totals.abandons,
      timp_total_sec: Math.round(p.totals.durationMs / 1000),
      prima_rezolvare: p.firstCompletedAt ? p.firstCompletedAt.slice(0, 10) : '',
      ultima_activitate: p.lastPlayedAt.slice(0, 10),
      a_dat_batai_de_cap: isDifficult(state, l.id) ? 'da' : 'nu',
    };
    rows.push(CSV_COLUMNS.map((c) => csvField(cells[c])).join(CSV_SEPARATOR));
  }
  return BOM + rows.join('\r\n') + '\r\n';
}

/** `poiana-progres-YYYY-MM-DD.csv`, in local time. */
export function csvFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `poiana-progres-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`;
}

/** Hands the text to the browser as a download; no network involved. */
export function downloadCsv(text: string, name = csvFileName()): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
