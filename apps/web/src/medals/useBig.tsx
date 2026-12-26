import { Suspense, lazy, useState, type ReactNode } from 'react';
import type { Locale } from '@poiana/shared';
import type { GamificationData } from '@/platform/gamification';
import type { MedalView } from './steps';

const Big = lazy(() => import('./Big').catch(() => ({ default: () => null })));

/** The big view of a medal, over whichever page shows medals: a way to open it, and the view itself. */
export function useBig(all: readonly MedalView[], data: GamificationData, locale: Locale, still: boolean): [open: (id: string) => void, view: ReactNode] {
  const [asked, setAsked] = useState<{ id: string; open: boolean } | null>(null);
  const m = asked && all.find((x) => x.id === asked.id);
  return [
    (id) => setAsked({ id, open: true }),
    m && <Suspense fallback={null}><Big m={m} open={asked.open} onClose={() => setAsked({ ...asked, open: false })} data={data} locale={locale} still={still} /></Suspense>,
  ];
}
