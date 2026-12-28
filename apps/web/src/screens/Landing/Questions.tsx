import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { ChevronDown } from 'lucide-react';
import type { Locale } from '@poiana/shared';
import { useHomeWay } from '@/platform/offline/homeScreen';
import { useSettings } from '@/platform/settings/settingsStore';
import { HOME_PATH, HomeSteps } from './HomeSteps';

/** What a parent asks before handing the phone over. Every answer is true of the site as it is; nothing here is a promise. */
const ASKED: Record<Locale, { title: string; home: string; list: ReadonlyArray<readonly [string, string]> }> = {
  ro: {
    title: 'Ce întreabă părinții',
    home: 'Cum pun Poiana pe ecranul principal?',
    list: [
      ['Are reclame sau ceva de cumpărat?', 'Nu. Nu sunt reclame și nu e nimic de cumpărat. Pietrele prețioase se câștigă doar jucând.'],
      ['Ce date adună despre copil?', 'Niciuna. Nu cerem nume, vârstă sau cont, iar ce face copilul în jocuri nu se trimite nicăieri. În ligă sunt animale inventate, nu alți copii.'],
      ['Unde se păstrează progresul?', 'În browserul de pe acest dispozitiv. Pe alt dispozitiv copilul începe de la zero, iar dacă ștergeți datele browserului se șterge și progresul. Pe iPhone și iPad, Safari îl poate șterge și singur după mai multe zile în care nu intrați pe pagină. Iconița de pe ecranul principal îl ține mai bine.'],
      ['Cum îl ajut pe cel mic?', 'Stați lângă el la primul joc și porniți sunetul. Dacă un nivel nu iese, data viitoare vine cu un mic ajutor. „Baia”, „Cămara”, „Câte sunt?” și „Bucățele” nu se pot pierde. Când ținta zilei e atinsă (cam două-trei niveluri), e un moment bun de oprit.'],
    ],
  },
  en: {
    title: 'What parents ask',
    home: 'How do I put Poiana on the Home Screen?',
    list: [
      ['Are there ads, or things to buy?', 'No. There are no ads and nothing to buy. Gems are won by playing, and in no other way.'],
      ['What does it collect about my child?', 'Nothing. We ask for no name, age or account, and what a child does in the games is sent nowhere. The animals in the league are invented, not other children.'],
      ['Where is the progress kept?', 'In the browser on this device. On another device a child starts from zero, and clearing the browser’s data clears the progress too. On iPhone and iPad, Safari can also clear it by itself after several days without a visit. The icon on the Home Screen keeps it better.'],
      ['How do I help a small child?', 'Sit beside them for the first game and turn the sound on. If a level does not work out, the next try comes with a little help. “Bath Time”, “The Pantry”, “How Many?” and “Bits and Pieces” cannot be lost. When the day’s goal is reached (about two or three levels), it is a good moment to stop.'],
    ],
  },
};

/** The parents' questions, each opened in place; the way to the Home Screen has an address of its own (`HOME_PATH`). */
export function Questions() {
  const locale = useSettings((s) => s.locale);
  const w = ASKED[locale];
  const way = useHomeWay();
  const { hash, key } = useLocation();
  const home = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = home.current;
    if (!el || hash !== HOME_PATH.slice(1)) return;
    el.open = true;
    el.scrollIntoView({ block: 'center' });
    el.querySelector('summary')?.focus({ preventScroll: true });
  }, [hash, key]);
  return (
    <section aria-labelledby="asked-title" className="mt-12">
      <h3 id="asked-title" className="mb-4 text-xl max-sm:text-lg">{w.title}</h3>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 [overflow-wrap:anywhere]">
        {w.list.map(([q, a]) => <Question key={q} q={q}>{a}</Question>)}
        {way && <Question ref={home} id={HOME_PATH.slice(2)} q={w.home}><HomeSteps way={way} locale={locale} /></Question>}
      </div>
    </section>
  );
}

function Question({ q, id, ref, children }: { q: string; id?: string; ref?: React.Ref<HTMLDetailsElement>; children: ReactNode }) {
  return (
    <details ref={ref} id={id} className="group slab-border rounded-2xl bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 font-extrabold text-heading tap hover:bg-muted outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{q}</span>
        <ChevronDown aria-hidden className="size-6 shrink-0 text-muted-foreground transition-[rotate] duration-200 ease-(--ease-out) group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 text-muted-foreground group-open:animate-float-in">{children}</div>
    </details>
  );
}
