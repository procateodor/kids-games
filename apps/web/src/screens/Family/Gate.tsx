import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Delete } from 'lucide-react';
import { Button } from '@poiana/ui';
import { GATE_TRIES, useGate } from '@/platform/session/gate';
import { useSettings } from '@/platform/settings/settingsStore';
import { Title } from './Frame';
import { STRINGS } from './strings';

const KEY = 'h-14 w-full rounded-xl px-0 text-h2 tracking-normal short:h-11 [&_svg]:size-7';

/**
 * The adult gate (doc 22 §2): a multiplication an adult does at once and a young child cannot, answered on a keypad (no
 * text field on a surface a child may see, doc 11 B.2). Three wrong answers close it for 30 seconds, said aloud to
 * assistive technology. It says honestly what it is: a speed bump, not an age check. The same one in both builds.
 */
export function Gate() {
  const t = STRINGS[useSettings((s) => s.locale)].gate;
  const { question, lockedUntil, answer, unlock } = useGate();
  const [digits, setDigits] = useState('');
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'info'; alert: boolean } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const locked = now < lockedUntil;
  const seconds = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  useEffect(() => {
    if (!lockedUntil) return;
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= lockedUntil) { clearInterval(id); unlock(); setMessage({ text: t.unlocked, tone: 'info', alert: false }); }
    }, 1000);
    return () => clearInterval(id);
  }, [lockedUntil, unlock, t]);

  const submit = useCallback(() => {
    if (!digits || locked) return;
    const result = answer(Number(digits));
    setDigits('');
    if (result === 'wrong') setMessage({ text: t.wrong(GATE_TRIES - useGate.getState().wrong), tone: 'error', alert: false });
    else if (result === 'locked') {
      setNow(Date.now());
      setMessage({ text: t.locked(Math.ceil((useGate.getState().lockedUntil - Date.now()) / 1000)), tone: 'error', alert: true });
    }
  }, [digits, locked, answer, t]);

  const press = useCallback((d: string) => { if (!locked) setDigits((v) => (v.length < 3 ? v + d : v)); }, [locked]);
  const erase = () => setDigits((v) => v.slice(0, -1));

  // A keyboard works too: digits, Backspace, Enter.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^\d$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { erase(); e.preventDefault(); }
      else if (e.key === 'Enter' && !/^(BUTTON|A)$/.test((e.target as HTMLElement | null)?.tagName ?? '')) { submit(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, submit]);

  const digit = (d: string): ReactNode => <Button key={d} variant="quiet" className={KEY} disabled={locked} onClick={() => press(d)}>{d}</Button>;
  return (
    <section aria-labelledby="gate-title" data-testid="adult-gate"
      className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-4 rounded-3xl border-2 border-border bg-card px-5 py-6 max-[19rem]:px-3 short:max-w-3xl short:grid-cols-2 short:items-center short:gap-x-8 short:py-3 sm:px-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 short:gap-2">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
          <Title id="gate-title">{t.title}</Title>
          <p className="text-small text-muted-foreground">{t.intro}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-h2 font-black text-heading tabular-nums" data-testid="gate-question" data-a={question.a} data-b={question.b}>{t.question(question.a, question.b)}</p>
          <div role="group" aria-label={t.answer} className="grid h-14 w-24 place-items-center rounded-xl border-2 border-b-4 border-border-strong bg-input text-h2 font-black text-heading tabular-nums short:h-11">
            <output aria-label={t.answer} data-testid="gate-answer">{digits || <span className="sr-only">{t.empty}</span>}</output>
          </div>
        </div>
        {/* Announced once: polite news, or an alert when the gate closes. The countdown below is visual only, so a
            screen reader is not interrupted every second. */}
        <p className="sr-only" role={message?.alert ? 'alert' : 'status'} data-testid="gate-announcement">{message?.text}</p>
        {(locked || message) && (
          <p aria-hidden data-testid="gate-message" className={locked || message?.tone === 'error' ? 'text-small font-bold text-danger-text' : 'text-small font-bold text-foreground'}>
            {locked ? t.locked(seconds) : message?.text}
          </p>
        )}
        <p className="text-caption text-muted-foreground short:order-last">{t.honest}</p>
      </div>
      <div role="group" aria-label={t.keypad} className="grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(digit)}
        <Button variant="quiet" className={KEY} disabled={locked || !digits} aria-label={t.erase} title={t.erase} onClick={erase}><Delete aria-hidden /></Button>
        {digit('0')}
        <Button className={KEY} disabled={locked || !digits} aria-label={t.confirm} title={t.confirm} onClick={submit} data-pad-main=""><ArrowRight aria-hidden strokeWidth={3} /></Button>
      </div>
    </section>
  );
}
