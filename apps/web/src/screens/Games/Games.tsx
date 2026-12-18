import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Infinity as InfinityIcon, Play } from 'lucide-react';
import { Button, LearningPath, SegmentedControl, SegmentedControlItem } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { SNAKE_DIFFICULTIES, SNAKE_GAME_ID, SNAKE_LEVELS, SNAKE_TITLE, SNAKE_UNITS, type Difficulty } from '@/games/snake';
import { selectEndlessBest, useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { SkipLink } from '@/ui/SkipLink';
import { Bar } from '@/screens/Landing/Landing';
import { Side, StatsRow } from './Side';
import { GAMES_STRINGS } from './strings';
import { UNIT_TONES, playEndlessPath, playLevelPath, unitItems } from './snake';
import '@/design/ui.css';

/*
 * `/jocuri`, the games page (D-128), built wholly on @poiana/ui like the landing. Duolingo's shape: the game's level
 * path in the middle (Snake's three parts, a boss at the end of each), the endless mode above it, and a side with the
 * streak, gems, hearts, today's goal, the week's league, today's quests and the achievements. On a phone the four
 * counters stay pinned under the bar and the side follows the path.
 */
export function Games() {
  const { t } = useTranslation('shell');
  useDocumentTitle(t('seo.games'));
  useLibraryPage();
  useGamificationSync();
  const locale = useSettings((s) => s.locale) as Locale;
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const navigate = useNavigate();
  const s = GAMES_STRINGS[locale];

  return (
    <div data-ui className="min-h-dvh bg-background text-foreground">
      <SkipLink target="games-title">{t('welcome.skip')}</SkipLink>
      <Bar still={still} />
      <StatsRow data={data} now={now} locale={locale}
        className="sticky top-0 z-20 border-b border-border bg-background/95 px-4 py-2 backdrop-blur lg:hidden" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 pb-20 pt-6 sm:px-5 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-10">
        <div className="grid min-w-0 content-start gap-8">
          <header className="grid gap-2">
            <h1 id="games-title" tabIndex={-1} className="text-small font-extrabold uppercase tracking-[0.08em] text-muted-foreground outline-none">{s.title}</h1>
            <h2 className="text-display font-black text-heading">{SNAKE_TITLE[locale]}</h2>
            <p className="max-w-prose text-body-lg text-muted-foreground">{s.lead}</p>
          </header>
          <EndlessCard locale={locale} onPlay={(d) => navigate(playEndlessPath(d))} />
          <div className="mx-auto grid w-full max-w-md gap-12">
            {SNAKE_UNITS.map((u) => {
              const levels = SNAKE_LEVELS.filter((l) => l.unit === u.unit);
              return (
                <LearningPath
                  key={u.unit}
                  unit={{ eyebrow: s.unit(u.unit), title: u.title[locale], tone: UNIT_TONES[u.unit] }}
                  items={unitItems(data, u.unit, locale)}
                  labels={s.path}
                  levelText={(i, n) => `${levels[i - 1]?.boss ? s.boss : s.level(i, n)} · ${levels[i - 1]?.goal[locale] ?? ''}`}
                  onStart={(id) => navigate(playLevelPath(id))}
                />
              );
            })}
          </div>
        </div>
        <aside className="grid content-start gap-6">
          <StatsRow data={data} now={now} locale={locale} className="hidden lg:flex" />
          <Side data={data} now={now} locale={locale} />
        </aside>
      </main>
    </div>
  );
}

/** Endless: the classic game, a difficulty to pick, the best score on each, and PLAY. */
function EndlessCard({ locale, onPlay }: { locale: Locale; onPlay(d: Difficulty): void }) {
  const s = GAMES_STRINGS[locale];
  const [difficulty, setDifficulty] = useState<Difficulty>('classic');
  const best = useGamification((d) => selectEndlessBest(d, SNAKE_GAME_ID, difficulty));
  const about = SNAKE_DIFFICULTIES.find((d) => d.id === difficulty)?.about[locale];
  return (
    <section aria-labelledby="endless-title" className="relative overflow-hidden rounded-3xl bg-green-800 p-5 text-white sm:p-6">
      <SnakeDoodle />
      <div className="relative grid gap-4 sm:max-w-[60%]">
        <div className="grid gap-1">
          <h2 id="endless-title" className="flex items-center gap-2 text-h2 font-black text-white [&_svg]:size-7 [&_svg]:stroke-[3]">
            <InfinityIcon aria-hidden /> {s.endless.title}
          </h2>
          <p className="text-body font-bold text-white">{s.endless.lead}</p>
        </div>
        <SegmentedControl size="sm" value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)} aria-label={s.endless.title}>
          {SNAKE_DIFFICULTIES.map((d) => (
            <SegmentedControlItem key={d.id} value={d.id}>{d.name[locale]}</SegmentedControlItem>
          ))}
        </SegmentedControl>
        <p className="text-small font-bold text-white">{about}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variant="neutral" size="lg" leading={<Play aria-hidden className="fill-current" />} onClick={() => onPlay(difficulty)}>
            {s.endless.play}
          </Button>
          <span className="text-body font-extrabold tabular-nums">{s.endless.best(best)}</span>
        </div>
        <p className="text-small font-bold text-white">{s.endless.practice}</p>
      </div>
    </section>
  );
}

/** A friendly snake curled in the card's corner (decoration). */
function SnakeDoodle() {
  return (
    <svg viewBox="0 0 220 180" aria-hidden className="pointer-events-none absolute -bottom-4 -right-6 hidden w-64 sm:block">
      <path d="M20 150c40 0 40-50 80-50s40 50 80 50 30-40 10-70-60-20-60-50 30-40 60-30"
        fill="none" stroke="#1F7A00" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" opacity=".35" />
      <path d="M20 146c40 0 40-50 80-50s40 50 80 50 30-40 10-70-60-20-60-50 30-40 60-30"
        fill="none" stroke="#A5ED6E" strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="190" cy="16" r="20" fill="#A5ED6E" />
      <circle cx="184" cy="10" r="5" fill="#fff" /><circle cx="198" cy="10" r="5" fill="#fff" />
      <circle cx="185" cy="11" r="2.5" fill="#173300" /><circle cx="199" cy="11" r="2.5" fill="#173300" />
      <circle cx="62" cy="40" r="13" fill="#FF4B4B" /><path d="M62 28c2-6 6-8 10-8" stroke="#1F7A00" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}
