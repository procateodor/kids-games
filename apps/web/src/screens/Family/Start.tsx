import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { LockOpen, Smartphone, Trash, UsersRound } from 'lucide-react';
import { Button } from '@poiana/ui';
import type { DeviceAccounts } from '@/platform/account/device';
import type { No } from '@/platform/account/types';
import { Sheet } from './Frame';
import { Kids } from './Home';
import { WRAPS, Note, Refusal, useWords } from './form';

/**
 * Behind the gate, on a device without an account: first the children, whom an adult adds and takes off here with or
 * without one, and what they have played; then what an account is good for, the two ways to have it, and in plain words
 * what it does and does not protect.
 */
export function Start({ back, onOpen }: { back: DeviceAccounts; onOpen(): void }) {
  const t = useWords();
  const navigate = useNavigate();
  const [no, setNo] = useState<No | null>(null);
  const state = back.state();
  if (state === 'newer') return <Sheet title={t.start.title}><Note>{t.start.newer}</Note></Sheet>;
  const truths: Array<[ReactNode, string]> = [
    [<UsersRound key="i" />, t.start.truths.apart], [<Smartphone key="i" />, t.start.truths.here], [<LockOpen key="i" />, t.start.truths.open], [<Trash key="i" />, t.start.truths.wiped],
  ];
  return (
    <Sheet title={t.start.title} wide>
      <Kids />
      <section aria-labelledby="account-title" className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t-2 border-border pt-5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
          <h2 id="account-title" className="text-h3 font-extrabold text-heading">{t.home.account}</h2>
          <p className="text-small text-muted-foreground text-pretty">{t.start.lead}</p>
        </div>
        {state === 'broken' && <Note>{t.start.broken}</Note>}
        <Refusal no={no} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <Button asChild variant="quiet" block className={WRAPS}><Link to="/cont/creare">{t.start.make}</Link></Button>
          <Button variant="quiet" block className={WRAPS} aria-describedby="trial-note" onClick={() => {
            const a = back.trial();
            if (a.step === 'no') setNo(a); else { onOpen(); void navigate('/cont', { replace: true }); }
          }}>{t.start.trial}</Button>
          <p id="trial-note" className="text-center text-caption text-muted-foreground">{t.start.trialNote}</p>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 rounded-2xl bg-muted p-[min(1rem,4vw)]">
          <h3 className="text-small font-extrabold text-heading">{t.start.knows}</h3>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5 text-small text-foreground">
            {truths.map(([sign, text]) => (
              <li key={text} className="flex gap-3 [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"><span aria-hidden className="shrink-0">{sign}</span><span className="min-w-0">{text}</span></li>
            ))}
          </ul>
        </div>
        <p className="text-caption text-muted-foreground">{t.start.elsewhere}</p>
      </section>
    </Sheet>
  );
}
