import type { ReactNode } from 'react';
import { Download, EllipsisVertical, Share, SquarePlus } from 'lucide-react';
import type { Locale } from '@poiana/shared';
import { Button } from '@poiana/ui';
import { install, type HomeWay } from '@/platform/offline/homeScreen';

/** Where a grown-up finds how to put Poiana on the Home Screen: a question on the first page (Questions.tsx). */
export const HOME_PATH = '/#ecran';

export const HOME_TITLE: Record<Locale, string> = { ro: 'Pe ecranul principal', en: 'On the Home Screen' };

const WORDS: Record<Locale, {
  key: string; ask: string; ios: string[]; android: string[]; desktop: string; apart: string;
}> = {
  ro: {
    key: 'Adaugă pe ecran',
    ask: 'Browserul vă mai întreabă o dată, apoi iconița apare lângă celelalte aplicații.',
    ios: ['Apăsați semnul de partajare al browserului.', 'Alegeți rândul cu pătratul și plusul, pentru ecranul principal.', 'Confirmați. Iconița apare lângă celelalte aplicații.'],
    android: ['Deschideți meniul browserului, cele trei puncte.', 'Alegeți rândul pentru ecranul principal sau pentru instalare.', 'Confirmați. Iconița apare lângă celelalte aplicații.'],
    desktop: 'În Chrome sau Edge, apăsați semnul de instalare din bara de adrese. Pe un telefon sau pe o tabletă, deschideți pagina aceasta acolo și găsiți aici pașii.',
    apart: 'Pe iPhone și iPad, iconița ține progresul ei și începe de la zero. De aceea e bine să o adăugați înainte de primele jocuri.',
  },
  en: {
    key: 'Add to the screen',
    ask: 'The browser asks you once more, then the icon appears beside your other apps.',
    ios: ['Press the browser’s share sign.', 'Choose the row with the square and the plus, for the Home Screen.', 'Confirm. The icon appears beside your other apps.'],
    android: ['Open the browser’s menu, the three dots.', 'Choose the row for the Home Screen, or the one to install.', 'Confirm. The icon appears beside your other apps.'],
    desktop: 'In Chrome or Edge, press the install sign in the address bar. On a phone or a tablet, open this page there and you will find the steps here.',
    apart: 'On iPhone and iPad the icon keeps its own progress and starts from zero. So it is best added before the first games.',
  },
};

const SIGNS: Record<'ios' | 'android', ReactNode[]> = {
  ios: [<Share key="1" />, <SquarePlus key="2" />],
  android: [<EllipsisVertical key="1" />, <Download key="2" />],
};

/** The steps for the device in hand, each with the sign to look for; one key where the browser can ask by itself. */
export function HomeSteps({ way, locale }: { way: HomeWay; locale: Locale }) {
  const w = WORDS[locale];
  if (way === 'ask') return <div className="grid justify-items-start gap-3"><p>{w.ask}</p><Button size="sm" leading={<SquarePlus />} onClick={install}>{w.key}</Button></div>;
  if (way === 'desktop') return <p>{w.desktop}</p>;
  return (
    <div className="grid gap-3">
      <ol className="grid gap-3">
        {w[way].map((text, i) => (
          <li key={text} className="flex flex-wrap items-center gap-3">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-info-soft font-extrabold text-info-text [&_svg]:size-5">{SIGNS[way][i] ?? i + 1}</span>
            <span className="min-w-[min(100%,9rem)] flex-1">{text}</span>
          </li>
        ))}
      </ol>
      {way === 'ios' && <p>{w.apart}</p>}
    </div>
  );
}
