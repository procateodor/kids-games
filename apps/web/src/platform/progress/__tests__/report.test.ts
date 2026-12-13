import { levelIndex } from '@/platform/catalog/catalog';
import { createI18n } from '@poiana/i18n';
import type { LevelProgress, ProgressState } from '../types';
import { competencyCoverage, difficulties, isDifficult, progressSummary } from '../report';
import { CSV_COLUMNS, csvField, csvFileName, exportCsv } from '../csv';
import { emptyProgress } from '../progressStore';

const lp = (levelId: string, gameId: string, o: Partial<Omit<LevelProgress, 'totals'>> & { totals?: Partial<LevelProgress['totals']> } = {}): LevelProgress => ({
  levelId, gameId, completions: 0, firstCompletedAt: null, lastPlayedAt: '2026-12-01T10:00:00.000Z', ...o,
  totals: { attempts: 1, retries: 0, hintsShown: 0, abandons: 0, durationMs: 60_000, ...o.totals },
});

/** A fixed history: nav-01 done twice, nav-02 struggled, bal-01 done, nav-03 abandoned twice. */
function fixture(): ProgressState {
  const s = emptyProgress('Grupa „Fluturașilor”, mijlocie');
  s.levels = {
    'nav-01': lp('nav-01', 'drumul-lui-tup', { completions: 2, firstCompletedAt: '2026-12-01T09:00:00.000Z', lastPlayedAt: '2026-12-02T09:00:00.000Z', totals: { attempts: 2, durationMs: 90_000 } }),
    'nav-02': lp('nav-02', 'drumul-lui-tup', { completions: 1, firstCompletedAt: '2026-12-03T09:00:00.000Z', lastPlayedAt: '2026-12-03T09:00:00.000Z', totals: { attempts: 1, retries: 3, hintsShown: 1, durationMs: 120_000 } }),
    'nav-03': lp('nav-03', 'drumul-lui-tup', { lastPlayedAt: '2026-12-04T09:00:00.000Z', totals: { attempts: 2, abandons: 2, durationMs: 30_000 } }),
    'bal-01': lp('bal-01', 'balanta-lui-martinel', { completions: 1, firstCompletedAt: '2026-12-05T09:00:00.000Z', lastPlayedAt: '2026-12-05T11:30:00.000Z', totals: { durationMs: 3_600_000 } }),
  };
  return s;
}

describe('report selectors on a fixed history (doc 10 §5.4, §6.1)', () => {
  it('summarises with counts and sums only', () => {
    expect(progressSummary(fixture(), levelIndex)).toEqual({
      gamesPlayed: 2, levelsCompleted: 3, levelsTotal: levelIndex.length, durationMs: 90_000 + 120_000 + 30_000 + 3_600_000, lastActivity: '2026-12-05T11:30:00.000Z',
    });
    expect(progressSummary(emptyProgress(), levelIndex)).toMatchObject({ gamesPlayed: 0, levelsCompleted: 0, lastActivity: null });
  });
  it('ignores stored levels that are no longer in the index', () => {
    const s = fixture();
    s.levels['gone-99'] = lp('gone-99', 'drumul-lui-tup', { completions: 1 });
    expect(progressSummary(s, levelIndex).levelsCompleted).toBe(3);
  });
  it('lists exactly the levels the printed rule selects, with their reasons', () => {
    expect(difficulties(fixture()).sort((a, b) => a.levelId.localeCompare(b.levelId))).toEqual([
      { levelId: 'nav-02', reasons: ['retries', 'hints'] },
      { levelId: 'nav-03', reasons: ['abandons'] },
    ]);
    expect(isDifficult(fixture(), 'nav-01')).toBe(false);
    expect(isDifficult(fixture(), 'nav-02')).toBe(true);
  });
  it('counts coverage per competence over the whole index', () => {
    const cov = competencyCoverage(fixture(), levelIndex);
    expect(cov.length).toBeGreaterThan(0);
    for (const c of cov) {
      expect(c.levelsCompleted).toBeLessThanOrEqual(c.levelsAvailable);
      const linking = levelIndex.filter((l) => l.competencies.some((x) => x.ref === c.ref));
      expect(c.levelsAvailable).toBe(linking.length);
      expect(c.levelsCompleted).toBe(linking.filter((l) => ['nav-01', 'nav-02', 'bal-01'].includes(l.id)).length);
    }
  });
});

/** A minimal RFC 4180 reader with `;` as the separator, for the assertions. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let f = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; continue; }
    if (c === '"') q = true;
    else if (c === ';') { row.push(f); f = ''; }
    else if (c === '\r') continue;
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  return rows;
}

describe('CSV export (doc 10 §6.2)', () => {
  const opts = { header: (c: string) => c, gameTitle: (id: string) => (id === 'drumul-lui-tup' ? 'Drumul lui Țup' : 'Balanța lui Martinel'), levelTitle: (l: { title: { ro: string } }) => l.title.ro };
  it('starts with a byte-order mark, has the fifteen columns and one row per level with an attempt', () => {
    const text = exportCsv(fixture(), levelIndex, opts);
    expect(text.charCodeAt(0)).toBe(0xfeff);
    const lines = text.slice(1).trimEnd().split('\r\n');
    expect(lines[0]).toBe(CSV_COLUMNS.join(';'));
    expect(lines).toHaveLength(1 + 4);
  });
  it('keeps Romanian letters and quotes fields with a separator or quote', () => {
    const text = exportCsv(fixture(), levelIndex, opts);
    expect(text).toContain('\r\n"Grupa „Fluturașilor”, mijlocie";Drumul lui Țup;2;');
    const rows = parseCsv(text.slice(1));
    const nav02 = rows.find((r) => r[1] === 'Drumul lui Țup' && r[2] === '2')!;
    expect(nav02[0]).toBe('Grupa „Fluturașilor”, mijlocie');
    expect(nav02[CSV_COLUMNS.indexOf('a_dat_batai_de_cap')]).toBe('da');
    expect(rows.every((r) => r.length === CSV_COLUMNS.length)).toBe(true);
    expect(csvField('a "b"; c')).toBe('"a ""b""; c"');
    expect(csvField('fără')).toBe('fără');
    expect(csvField(12)).toBe('12');
  });
  it('writes machine formats: ISO dates, whole seconds, da/nu', () => {
    const bal = parseCsv(exportCsv(fixture(), levelIndex, opts).slice(1)).find((r) => r[1] === 'Balanța lui Martinel')!;
    expect(bal[CSV_COLUMNS.indexOf('timp_total_sec')]).toBe('3600');
    expect(bal[CSV_COLUMNS.indexOf('prima_rezolvare')]).toBe('2026-12-05');
    expect(bal[CSV_COLUMNS.indexOf('ultima_activitate')]).toBe('2026-12-05');
    expect(bal[CSV_COLUMNS.indexOf('a_dat_batai_de_cap')]).toBe('nu');
  });
  it('is named poiana-progres-YYYY-MM-DD.csv', () => {
    expect(csvFileName(new Date(2026, 0, 5))).toBe('poiana-progres-2026-01-05.csv');
  });
});

describe('counted nouns (doc 04 §8.2)', () => {
  it('follow the Romanian rule and never print „1 niveluri” or „20 niveluri”', async () => {
    const i18n = await createI18n('ro');
    const n = (count: number) => i18n.t('common:count.level', { count });
    expect([1, 2, 19, 20, 30, 101, 120].map(n)).toEqual(['1 nivel', '2 niveluri', '19 niveluri', '20 de niveluri', '30 de niveluri', '101 niveluri', '120 de niveluri']);
    expect(i18n.t('common:count.times', { count: 1 })).toBe('o dată');
    expect(i18n.t('common:count.times', { count: 2 })).toBe('de 2 ori');
    expect(i18n.t('common:count.times', { count: 20 })).toBe('de 20 de ori');
    await i18n.changeLanguage('en');
    await i18n.loadNamespaces('common');
    expect(i18n.t('common:count.level', { count: 1 })).toBe('1 level');
    expect(i18n.t('common:count.level', { count: 2 })).toBe('2 levels');
  });
});
