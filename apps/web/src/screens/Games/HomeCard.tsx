import { useEffect } from 'react';
import { Link } from 'react-router';
import { SquarePlus, X } from 'lucide-react';
import { Button } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { install, type HomeWay } from '@/platform/offline/homeScreen';
import { useSettings } from '@/platform/settings/settingsStore';
import { HOME_PATH } from '@/screens/Landing/HomeSteps';

const WORDS: Record<Locale, { title: string; text: string; ios: string; add: string; how: string; close: string }> = {
  ro: {
    title: 'Pentru un adult', text: 'Poiana poate sta lângă celelalte aplicații: se deschide dintr-o atingere, și fără internet.',
    ios: 'Pe iPhone și iPad, iconița începe de la zero. De aceea spunem din prima zi.', add: 'Adaugă pe ecran', how: 'Vezi cum', close: 'Nu, mulțumim',
  },
  en: {
    title: 'For a grown-up', text: 'Poiana can sit beside your other apps: it opens with one tap, without the internet too.',
    ios: 'On iPhone and iPad the icon starts from zero. That is why we say so on the first day.', add: 'Add to the screen', how: 'See how', close: 'No, thank you',
  },
};

/** The one offer of the Home Screen (homeOffer.ts): under what there is to play, never over it, and closed for good. */
export default function HomeCard({ way, today, locale }: { way: HomeWay; today: string; locale: Locale }) {
  const w = WORDS[locale];
  const set = useSettings((s) => s.set);
  useEffect(() => set('homeAsked', today), [set, today]);
  return (
    <section aria-label={w.title} data-home-offer={way} className="slab-border grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl bg-card p-4 [overflow-wrap:anywhere] sm:px-5">
      {/* (with the browser's text set twice as large the words go under the sign, not into a strip beside it) */}
      <div className="flex flex-wrap items-start gap-3">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted text-heading [&_svg]:size-7"><SquarePlus /></span>
        <div className="grid min-w-[min(100%,9rem)] flex-1 gap-1">
          <h2 className="text-body font-black text-heading">{w.title}</h2>
          <p className="text-small text-muted-foreground">{w.text}{way === 'ios' && ` ${w.ios}`}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {way === 'ask'
          ? <Button size="sm" variant="secondary" onClick={install}>{w.add}</Button>
          : <Button size="sm" variant="secondary" asChild><Link to={HOME_PATH}>{w.how}</Link></Button>}
        <Button size="sm" variant="quiet" leading={<X />} onClick={() => set('homeAsked', 'no')}>{w.close}</Button>
      </div>
    </section>
  );
}
