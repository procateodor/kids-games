import { useEffect, useMemo, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { cn, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, THEMES, Toaster, type ThemeId } from '@poiana/ui';
import { Swatches } from './kit';
import { SECTIONS } from './sections';
import { applyBrand, applyTheme, storedBrand, storedTheme, type ThemeChoice } from './theme';

const CHOICES: Array<{ value: ThemeChoice; label: string; Icon: typeof Sun }> = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

/** The runbook: a top bar with the theme switch, a sidebar of sections, and every section of the library in order. */
export function App() {
  const [theme, setTheme] = useState<ThemeChoice>(storedTheme);
  const [brand, setBrand] = useState<ThemeId>(storedBrand);
  useEffect(() => applyBrand(brand), [brand]);
  const [active, setActive] = useState(SECTIONS[0]?.id ?? '');
  useEffect(() => applyTheme(theme), [theme]);
  // refresh returns to the same section and the same place in it (stored per tab)
  useEffect(() => {
    const KEY = 'poiana-runbook-place';
    const restore = () => {
      const hash = location.hash.slice(1);
      let place: { id: string; top: number } | null = null;
      try { place = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { place = null; }
      const id = hash || place?.id;
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      // instant: the page scrolls smoothly by default, and a second smooth scroll would cut the first short
      el.scrollIntoView({ behavior: 'instant' });
      // then put the section's top exactly where it was on screen
      if (!hash && place) window.scrollBy({ top: el.getBoundingClientRect().top - place.top, behavior: 'instant' });
    };
    requestAnimationFrame(() => requestAnimationFrame(restore));
    let frame = 0;
    const save = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const header = 88; // the sticky header's height; the section under it is the one being read
        const current = SECTIONS.map((s) => document.getElementById(s.id)).find((el) => el && el.getBoundingClientRect().bottom > header);
        if (current) sessionStorage.setItem(KEY, JSON.stringify({ id: current.id, top: Math.round(current.getBoundingClientRect().top) }));
      });
    };
    addEventListener('scroll', save, { passive: true });
    return () => { removeEventListener('scroll', save); cancelAnimationFrame(frame); };
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (seen) setActive(seen.target.id);
    }, { rootMargin: '-20% 0px -70% 0px' });
    for (const s of SECTIONS) { const el = document.getElementById(s.id); if (el) io.observe(el); }
    return () => io.disconnect();
  }, []);
  const groups = [...new Set(SECTIONS.map((s) => s.group))];
  // rendered once: a theme change or the sidebar highlight must not re-render every section
  const sections = useMemo(() => SECTIONS.map(({ id, Component }) => <Component key={id} />), []);

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b-2 border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-5">
          <span className="grid size-9 place-items-center rounded-xl bg-green-500 text-white shadow-[0_3px_0_var(--color-green-600)]" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor"><path d="M12 3c4 0 7 3 7 7.5 0 4.6-3.5 9.5-7 10.5-3.5-1-7-5.9-7-10.5C5 6 8 3 12 3Z" /></svg>
          </span>
          <div className="mr-auto min-w-0 leading-tight">
            <p className="text-h3 font-black text-heading">Poiana UI</p>
            <p className="hidden text-caption font-bold text-muted-foreground sm:block">Runbook · tokens, components, states, characters</p>
          </div>
          <Select value={brand} onValueChange={(v) => setBrand(v as ThemeId)}>
            <SelectTrigger size="sm" aria-label="Brand theme" className="w-auto min-w-0 sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {THEMES.map((t) => (
                <SelectItem key={t.id} value={t.id} icon={<Swatches colors={t.swatches} />}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div role="radiogroup" aria-label="Theme" className="flex gap-1 rounded-2xl bg-muted p-1">
            {CHOICES.map(({ value, label, Icon }) => (
              <button key={value} type="button" role="radio" aria-checked={theme === value} onClick={() => setTheme(value)}
                className={cn('flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-caption sm:px-3 font-extrabold uppercase tracking-[0.06em] transition-colors',
                  theme === value ? 'bg-card text-link shadow-[0_2px_0_var(--card-edge)]' : 'text-muted-foreground hover:text-foreground')}>
                <Icon className="size-4" aria-hidden /><span className="sr-only sm:not-sr-only">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Sections" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] self-start overflow-y-auto py-8 lg:block">
          {groups.map((g) => (
            <div key={g} className="mb-6">
              <p className="mb-2 px-3 text-caption font-extrabold uppercase tracking-[0.1em] text-subtle">{g}</p>
              <ul className="grid gap-0.5">
                {SECTIONS.filter((s) => s.group === g).map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} aria-current={active === s.id ? 'true' : undefined}
                      className={cn('block rounded-xl px-3 py-2 text-small font-bold transition-colors',
                        active === s.id ? 'bg-info-soft text-info-text' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <main className="min-w-0">
          {sections}
        </main>
      </div>
      {/* the one toast stage of the page */}
      <Toaster />
    </div>
  );
}
