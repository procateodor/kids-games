import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { LockOpen, Smartphone, Trash, UsersRound } from 'lucide-react';
import { Button, Character } from '@poiana/ui';
import type { DeviceAccounts } from '@/platform/account/device';
import type { No } from '@/platform/account/types';
import { family } from '@/platform/storage/family';
import { Sheet } from './Frame';
import { Played } from './Played';
import { LINK, WRAPS, Note, Refusal, useWords } from './form';
import { FRESH_PATH } from './words';

/**
 * Behind the gate, on a device without an account: what one is good for, the two ways to have it, and in plain words
 * what it does and does not protect; and what the children have played, account or not.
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
    <Sheet title={t.start.title} lead={<p className="text-body">{t.start.lead}</p>}>
      {state === 'broken' && <Note>{t.start.broken}</Note>}
      <div aria-hidden className="flex justify-center -space-x-3 short:hidden">
        {(['mimi', 'tup', 'nori'] as const).map((who) => <Character key={who} who={who} pose="idle" size={84} motion={false} shadow={false} className="h-auto w-21 min-w-0 shrink" />)}
      </div>
      <Refusal no={no} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <Button asChild size="lg" block className={WRAPS}><Link to="/cont/creare" data-pad-main="">{t.start.make}</Link></Button>
        <Button variant="quiet" block className={WRAPS} aria-describedby="trial-note" onClick={() => {
          const a = back.trial();
          if (a.step === 'no') setNo(a); else { onOpen(); void navigate('/cont', { replace: true }); }
        }}>{t.start.trial}</Button>
        <p id="trial-note" className="text-center text-caption text-muted-foreground">{t.start.trialNote}</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 rounded-2xl bg-muted p-[min(1rem,4vw)]">
        <h2 className="text-small font-extrabold text-heading">{t.start.knows}</h2>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5 text-small text-foreground">
          {truths.map(([sign, text]) => (
            <li key={text} className="flex gap-3 [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"><span aria-hidden className="shrink-0">{sign}</span><span className="min-w-0">{text}</span></li>
          ))}
        </ul>
      </div>
      {/* (an adult without an account asks the same thing: what was played) */}
      <Played kids={family().kids} />
      <p className="text-caption text-muted-foreground">{t.start.elsewhere}</p>
      <Link to={FRESH_PATH} className={LINK}>{t.fresh.link}</Link>
    </Sheet>
  );
}
