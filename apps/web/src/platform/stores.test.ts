import { defaultSettings, SETTINGS_KEY, selectAutoHints, selectSpeedFactor, useSettings, CLASS_NAME_MAX } from './settings/settingsStore';
import { HISTORY_MAX, PROGRESS_KEY, useProgress } from './progress/progressStore';
import { storageStatus } from './storage/safeStorage';

const input = { levelId: 'nav-01', gameId: 'drumul-lui-tup', durationMs: 5000, moves: 3, runs: 0, retries: 1, hintsShown: 1, restarts: 0 };

describe('settings store', () => {
  beforeEach(() => useSettings.setState({ ...defaultSettings }));
  it('defaults to Romanian, light, classroom off; persists under its key', () => {
    expect(useSettings.getState()).toMatchObject({ locale: 'ro', theme: 'system', classroomMode: false, activeClassId: 'local' });
    useSettings.getState().set('classroomMode', true);
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!).state.classroomMode).toBe(true);
  });
  it('caps the class name at 30 characters', () => {
    useSettings.getState().set('className', 'x'.repeat(50));
    expect(useSettings.getState().className).toHaveLength(CLASS_NAME_MAX);
  });
  it('derives automatic hints and the speed factor', () => {
    expect(selectAutoHints({ ...defaultSettings })).toBe(true);
    expect(selectAutoHints({ ...defaultSettings, classroomMode: true })).toBe(false);
    expect(selectAutoHints({ ...defaultSettings, classroomMode: true, autoHints: 'on' })).toBe(true);
    expect(selectSpeedFactor({ ...defaultSettings, speed: 'slow' })).toBe(1.6);
  });
  it('rehydrates, ignoring unknown and wrongly typed fields', async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ state: { locale: 'en', theme: 42, bogus: true }, version: 1 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().locale).toBe('en');
    expect(useSettings.getState().theme).toBe('system');
    expect('bogus' in useSettings.getState()).toBe(false);
  });
  it('keeps a copy of unreadable data and starts from defaults', async () => {
    localStorage.setItem(SETTINGS_KEY, '{not json');
    await useSettings.persist.rehydrate();
    expect(localStorage.getItem(`${SETTINGS_KEY}.corrupt`)).toBe('{not json');
    expect(storageStatus.corrupt.has(SETTINGS_KEY)).toBe(true);
    expect(useSettings.getState().locale).toBe('ro');
  });
});

describe('progress store', () => {
  beforeEach(() => useProgress.getState().resetAll());
  it('records completions and abandons with totals', () => {
    const p = useProgress.getState();
    p.recordAbandon(input, 1_000_000);
    p.recordCompletion({ ...input, retries: 3 }, 2_000_000);
    const l = useProgress.getState().levels['nav-01']!;
    expect(l).toMatchObject({ completions: 1, totals: { attempts: 2, retries: 4, hintsShown: 2, abandons: 1, durationMs: 10000 } });
    expect(l.firstCompletedAt).toBe(new Date(2_000_000).toISOString());
    expect(useProgress.getState().history[0]!.outcome).toBe('completed');
    expect(useProgress.getState().history[0]!.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
  });
  it('truncates history at 500', () => {
    for (let i = 0; i < HISTORY_MAX + 5; i++) useProgress.getState().recordAbandon(input, i);
    expect(useProgress.getState().history).toHaveLength(HISTORY_MAX);
  });
  it('resetAll removes the corrupt copies', () => {
    localStorage.setItem(`${PROGRESS_KEY}.corrupt`, 'x');
    useProgress.getState().recordCompletion(input);
    useProgress.getState().resetAll();
    expect(useProgress.getState().levels).toEqual({});
    expect(localStorage.getItem(`${PROGRESS_KEY}.corrupt`)).toBeNull();
  });
});
