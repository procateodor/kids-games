import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Info, TriangleAlert } from 'lucide-react';
import { Button, Field, Input, PasswordInput, cn } from '@poiana/ui';
import { accounts } from '@/platform/account/load';
import type { No } from '@/platform/account/types';
import { useSettings } from '@/platform/settings/settingsStore';
import { STRINGS, sayNo } from './strings';

/** What the forms share: plain fields under the names a password manager looks for, and one place that says what went wrong. */

export const LINK = 'inline-flex min-h-11 items-center rounded-md font-extrabold text-link underline-offset-4 hover:underline';

/** On a key whose words may take two lines (a narrow screen, large text). */
export const WRAPS = 'h-auto min-h-12 min-w-0 px-[min(1.25rem,4vw)] py-2 text-center wrap-anywhere whitespace-normal';

export const useWords = () => STRINGS[useSettings((s) => s.locale)];
export type Wrong = Partial<Record<string, string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What is wrong with an address or a name, if anything. */
export const checkAddress = (v: string, w: { empty: string; email: string }): string | undefined =>
  !v ? w.empty : accounts().asks.email && !EMAIL.test(v) ? w.email : undefined;

/** What is wrong with a new password, before the back end is asked. */
export const checkNew = (v: string, w: { empty: string; short: string; long: string }): string | undefined =>
  !v ? w.empty : v.length < 10 ? w.short : v.length > 128 ? w.long : undefined;

/**
 * Sends a form's fields to `send` and shows its answer. The first field that is wrong takes the focus; after a refused
 * password its field is emptied and takes it, the rest stays as typed. `check` answers with what is wrong, by field.
 */
export function useSend(check: (v: Record<string, string>) => Wrong, send: (v: Record<string, string>) => Promise<No | null | undefined>) {
  const [wrong, setWrong] = useState<Wrong>({});
  const [no, setNo] = useState<No | null>(null);
  const [busy, setBusy] = useState(false);
  const going = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const onSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    const el = form.current;
    if (!el || going.current) return;
    const v = Object.fromEntries([...new FormData(el)].map(([k, x]) => [k, String(x)]));
    if (v.username) v.username = v.username.trim();
    const bad = check(v);
    setWrong(bad); setNo(null);
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) { (el.querySelector<HTMLElement>(`[name="${first}"]`) ?? el.querySelector<HTMLElement>('[aria-invalid="true"]'))?.focus(); return; }
    going.current = true; setBusy(true);
    let answer: No | null | undefined;
    try { answer = await send(v); } catch { answer = { step: 'no', why: 'unknown' }; }
    going.current = false;
    setBusy(false);
    if (!answer) return;
    setNo(answer);
    const typed = el.querySelector<HTMLInputElement>('input[name="password"], input[name="code"]');
    if (typed) { typed.value = ''; typed.focus(); }
  };
  return { form, onSubmit, wrong, no, busy, setWrong, setNo };
}

export function Form({ sender, submit, children }: { sender: ReturnType<typeof useSend>; submit: string; children: ReactNode }) {
  const { form, onSubmit, no, busy, setWrong } = sender;
  // a field put right is not wrong any more: „Completează acest câmp” stood red under a full field until the next sending
  const mended = (e: FormEvent) => {
    const { name } = e.target as HTMLInputElement;
    setWrong((w) => (w[name] ? { ...w, [name]: undefined } : w));
  };
  return (
    <form ref={form} noValidate onSubmit={(e) => void onSubmit(e)} onInput={mended} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <Refusal no={no} />
      {children}
      <Button type="submit" size="lg" block className={WRAPS} loading={busy} data-pad-main="">{submit}</Button>
    </form>
  );
}

/** Why it was refused, over the fields; read at once, and again with the field it is about. */
export function Refusal({ no }: { no: No | null }) {
  const locale = useSettings((s) => s.locale);
  return no && <Note bad><span id="refusal" data-testid="error-banner">{sayNo(locale, no, accounts().kind)}</span></Note>;
}

/** Something to know, over what it is about (plain, so the games' chunks stay as they are: the library's Alert shares its signs with them). */
export function Note({ bad = false, children }: { bad?: boolean; children: ReactNode }) {
  const Sign = bad ? TriangleAlert : Info;
  return (
    <div role={bad ? 'alert' : undefined} className={cn('flex gap-3 rounded-2xl border-2 p-[min(0.75rem,3vw)] text-small font-semibold text-foreground', bad ? 'border-red-200 bg-danger-soft dark:border-red-700/60' : 'border-blue-100 bg-info-soft dark:border-blue-700/50')}>
      <Sign aria-hidden className={cn('mt-0.5 size-5 shrink-0', bad ? 'text-danger-text' : 'text-info-text')} />
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3">{children}</div>
    </div>
  );
}

export function AddressField({ error, value, help = false }: { error?: string; value?: string; help?: boolean }) {
  const t = useWords();
  const { email } = accounts().asks;
  return (
    <Field label={email ? t.fields.email : t.fields.address} error={error} description={help && !email ? t.fields.addressHelp : undefined} reserveMessage>
      <Input name="username" required type={email ? 'email' : 'text'} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={254} defaultValue={value} hideStatusIcon />
    </Field>
  );
}

export function PasswordField({ error, label, fresh = false, refused }: { error?: string; label?: string; fresh?: boolean; refused?: boolean }) {
  const t = useWords();
  return (
    <Field label={label ?? t.fields.password} error={error} description={fresh ? t.fields.passwordHelp : undefined} reserveMessage>
      <PasswordInput name="password" autoComplete={fresh ? 'new-password' : 'current-password'} required
        showLabel={t.fields.show} hideLabel={t.fields.hide} hideStatusIcon aria-describedby={refused ? 'refusal' : undefined} />
    </Field>
  );
}

/** A line under a form that leads to another page: „Nu ai cont? Creează un cont”. */
export function Line({ text, to, link, state }: { text?: string; to: string; link: string; state?: unknown }) {
  return <p className="flex flex-wrap items-center gap-x-1.5 text-small text-muted-foreground">{text} <Link to={to} state={state} className={LINK}>{link}</Link></p>;
}
