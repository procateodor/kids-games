import { useEffect, useState } from 'react';
import { Button, SegmentedControl, SegmentedControlItem, THEMES, type ThemeId } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { SNAKE_LEVELS, SnakeGame, type Difficulty, type SnakeLocale, type SnakeOutcome } from '../index';
import '@/design/ui.css';

/**
 * A development page for Snake (not routed): pick a mode, a level or a difficulty, the language, the brand theme and
 * light or dark, and play; the last outcome shows under the game. Mount it anywhere while working on the game.
 */
export function SnakeDev() {
  const [mode, setMode] = useState<'adventure' | 'endless'>('adventure');
  const [levelId, setLevelId] = useState(SNAKE_LEVELS[0]!.id);
  const [difficulty, setDifficulty] = useState<Difficulty>('classic');
  const [locale, setLocale] = useState<SnakeLocale>('ro');
  const [brand, setBrand] = useState<ThemeId>('poiana');
  const [dark, setDark] = useState(false);
  const [best, setBest] = useState(0);
  const [last, setLast] = useState<SnakeOutcome | null>(null);
  const [key, setKey] = useState(0);
  const [bot, setBot] = useState(false);
  const muted = useSettings((s) => s.muted);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.brand = brand;
    html.classList.toggle('dark', dark);
    html.dataset.theme = dark ? 'dark' : 'light';
  }, [brand, dark]);

  const index = SNAKE_LEVELS.findIndex((l) => l.id === levelId);
  const nextLevel = SNAKE_LEVELS[index + 1];

  return (
    <div data-ui className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] bg-background text-foreground">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-border p-2">
        <SegmentedControl size="sm" value={mode} onValueChange={(v) => { setMode(v as 'adventure' | 'endless'); setKey((k) => k + 1); }} aria-label="Mode">
          <SegmentedControlItem value="adventure">Adventure</SegmentedControlItem>
          <SegmentedControlItem value="endless">Endless</SegmentedControlItem>
        </SegmentedControl>
        {mode === 'adventure' ? (
          <select aria-label="Level" className="h-10 min-w-0 max-w-full rounded-lg border-2 border-border bg-input px-2 text-small font-bold" value={levelId}
            onChange={(e) => { setLevelId(e.target.value); setKey((k) => k + 1); }}>
            {SNAKE_LEVELS.map((l) => <option key={l.id} value={l.id}>{l.id} · {l.title[locale]}{l.boss ? ' ★' : ''} — {l.goal[locale]}</option>)}
          </select>
        ) : (
          <SegmentedControl size="sm" value={difficulty} onValueChange={(v) => { setDifficulty(v as Difficulty); setKey((k) => k + 1); }} aria-label="Difficulty">
            {(['calm', 'classic', 'turbo'] as const).map((d) => <SegmentedControlItem key={d} value={d}>{d}</SegmentedControlItem>)}
          </SegmentedControl>
        )}
        <SegmentedControl size="sm" value={locale} onValueChange={(v) => setLocale(v as SnakeLocale)} aria-label="Language">
          <SegmentedControlItem value="ro">RO</SegmentedControlItem>
          <SegmentedControlItem value="en">EN</SegmentedControlItem>
        </SegmentedControl>
        <select aria-label="Theme" className="h-10 rounded-lg border-2 border-border bg-input px-2 text-small font-bold" value={brand} onChange={(e) => setBrand(e.target.value as ThemeId)}>
          {THEMES.map((th) => <option key={th.id} value={th.id}>{th.name}</option>)}
        </select>
        <Button size="sm" variant="quiet" aria-pressed={dark} onClick={() => setDark((d) => !d)}>{dark ? 'Dark' : 'Light'}</Button>
        <Button size="sm" variant="quiet" aria-pressed={bot} onClick={() => setBot((b) => !b)}>Autopilot {bot ? 'on' : 'off'}</Button>
        <span className="text-caption text-muted-foreground">sound {muted ? 'off' : 'on'} · best {best}</span>
      </div>
      <div className="mx-auto size-full max-w-5xl min-h-0">
        <SnakeGame key={`${mode}-${levelId}-${difficulty}-${key}`} mode={mode} levelId={levelId} difficulty={difficulty} bestScore={best} hearts={mode === 'adventure' ? 5 : undefined}
          locale={locale} autopilot={bot}
          onExit={() => setKey((k) => k + 1)}
          onNext={nextLevel ? () => { setLevelId(nextLevel.id); setKey((k) => k + 1); } : undefined}
          onFinish={(o) => { setLast(o); if (o.mode === 'endless' && o.score > best) setBest(o.score); }} />
      </div>
      <pre className="overflow-x-auto border-t-2 border-border p-2 text-caption">{last ? JSON.stringify(last) : 'no outcome yet'}</pre>
    </div>
  );
}
