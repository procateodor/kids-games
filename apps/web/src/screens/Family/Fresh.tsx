import { useState } from 'react';
import { Trash } from 'lucide-react';
import { Button, Checkbox } from '@poiana/ui';
import { SETTINGS_KEY, useSettings } from '@/platform/settings/settingsStore';
import { family, page, renewKid, type Kid } from '@/platform/storage/family';
import { keyOf, who } from '@/platform/storage/who';
import { deleteProgress } from '@/ui/deleteProgress';
import { Ask } from './Ask';
import { Face, hasCharacter, nameOf } from './Faces';
import { Sheet } from './Frame';
import { useWords } from './form';
import { NAMES } from './words';

/** Whether a child plays for the class of this device. (What was won in a class of the account is the class's page's to delete.) */
function playsHere(id: string): boolean {
  if (id === who) return useSettings.getState().activeClassId === 'local';
  try { return ((JSON.parse(localStorage.getItem(keyOf(SETTINGS_KEY, id)) ?? 'null') as { state?: { activeClassId?: string } } | null)?.state?.activeClassId ?? 'local') === 'local'; } catch { return true; }
}

/**
 * „Șterge progresul”, for adults only: in the settings any child could have done it, and to another child too. Each child
 * by their face and name, one question that says what goes and what stays, and, for who wants it, everything the child has.
 * It asks for no account: what is on the tablet is the family's to delete.
 */
export function Fresh() {
  const t = useWords();
  const locale = useSettings((s) => s.locale);
  const [kids, setKids] = useState(() => family().kids);
  const [asked, setAsked] = useState<Kid | null>(null);
  const [all, setAll] = useState(false);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const name = (k: Kid) => nameOf(k, kids, locale);
  const refuse = (why: keyof typeof t.home.refused) => setSaid({ text: t.home.refused[why], bad: true });
  const remove = async () => {
    if (!asked) return;
    const was = name(asked);
    if (!family().kids.some((k) => k.id === asked.id)) { setKids(family().kids); return; }
    if (!all) {
      try { deleteProgress(asked.id); } catch { refuse('storage'); return; }
    } else {
      // (the child of this page begins again on a page of their own)
      if (asked.id === who && !(await page.can())) { refuse('offline'); return; }
      const no = renewKid(asked.id);
      if (no) { refuse(no); return; }
      if (asked.id === who) { page.load('jocuri/'); return; }
    }
    setKids(family().kids);
    setSaid({ text: t.fresh.done(was) });
  };
  const words = [...(all ? [t.fresh.body, t.fresh.all] : [t.fresh.body, asked && hasCharacter(asked) ? t.fresh.stays : '']), kids.length > 1 ? t.fresh.others : ''].filter(Boolean).join(' ');
  return (
    <Sheet title={t.fresh.title} lead={kids.length > 1 && <p>{t.fresh.lead}</p>} back="/cont" backLabel={t.back}>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {kids.map((k) => (
          <li key={k.id} data-kid={k.face} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-muted p-2">
            <Face kid={k} size={64} className="size-16" />
            <span className="grid min-w-0 flex-[1_1_5rem]">
              <span className="text-body font-extrabold wrap-anywhere text-heading">{name(k)}</span>
              {hasCharacter(k) && kids.length > 1 && <span className="text-caption text-muted-foreground">{t.home.friend(NAMES[k.face])}</span>}
            </span>
            {playsHere(k.id)
              ? <Button variant="quiet" size="sm" className="ml-auto min-h-11 text-danger-text" leading={<Trash aria-hidden />} aria-label={t.fresh.key(name(k))} onClick={() => { setSaid(null); setAll(false); setAsked(k); }}>{t.fresh.short}</Button>
              : <span className="basis-full text-caption text-muted-foreground">{t.fresh.class}</span>}
          </li>
        ))}
      </ul>
      <p role="status" className={said ? `text-small font-bold ${said.bad ? 'text-danger-text' : 'text-success-text'}` : 'sr-only'}>{said?.text}</p>
      <Ask open={!!asked} onClose={() => setAsked(null)} title={t.fresh.ask(asked ? name(asked) : '')} body={words} yes={all ? t.fresh.yesAll : t.fresh.yes} onYes={() => void remove()}>
        {asked && <Face kid={asked} size={72} className="mx-auto size-18" />}
        <Checkbox rowClassName="[&_span]:min-w-0 [&_span]:wrap-anywhere" label={t.fresh.too} checked={all} onCheckedChange={(v) => setAll(v === true)} />
      </Ask>
    </Sheet>
  );
}
