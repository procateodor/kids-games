import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Checkbox, Field, Input } from '@poiana/ui';
import { accounts } from '@/platform/account/load';
import { keepStorage } from '@/platform/storage/persist';
import { useSettings } from '@/platform/settings/settingsStore';
import { Sheet } from './Frame';
import { AddressField, Form, Line, PasswordField, checkAddress, checkNew, useSend, useWords } from './form';

/**
 * Make an account: a name or an address and a password, and on this device nothing more. The page says in one sentence
 * what the account is and is not. After „Am uitat parola” it makes the one that takes the old one's place (`over`).
 */
export function SignUp() {
  const t = useWords();
  const locale = useSettings((s) => s.locale);
  const navigate = useNavigate();
  const back = accounts();
  const { state } = useLocation();
  const over = back.kind === 'device' && !!(state as { over?: boolean } | null)?.over;
  // (who is in already has an account; the trial one may still become an account of one's own)
  const [inAlready] = useState(() => !over && back.open()?.trial === false);
  // (as the page opens: once the account is made, the line came up for the moment before the page left)
  const [others] = useState(() => !over && (back.kind === 'server' || back.state() === 'locked'));
  const [accepted, setAccepted] = useState({ terms: false, privacy: false });
  const { asks } = back;
  const sender = useSend((v) => ({
    ...(asks.name && !v.name?.trim() ? { name: t.wrong.empty } : {}),
    username: checkAddress(v.username ?? '', t.wrong),
    password: checkNew(v.password ?? '', t.wrong),
    ...(asks.consents ? { terms: accepted.terms ? undefined : t.wrong.accept, privacy: accepted.privacy ? undefined : t.wrong.accept } : {}),
  }), async (v) => {
    const form = { address: v.username!, password: v.password! };
    const a = over && back.kind === 'device' ? await back.startOver(form) : await back.signUp({ ...form, name: v.name?.trim(), accepted: true, locale });
    if (a.step === 'no') return a;
    if (back.kind === 'device') keepStorage();
    navigate(a.step === 'mail' ? '/cont/verificare' : '/cont', { replace: a.step !== 'mail', state: a.step === 'mail' ? { email: a.to } : null });
  });
  if (inAlready) return <Navigate to="/cont" replace />;
  return (
    <Sheet title={over ? t.create.overTitle : t.create.title} lead={<p>{over ? t.create.overTruth : back.kind === 'device' ? t.create.truth : t.create.adults}</p>} back={back.kind === 'device' ? '/cont' : undefined} backLabel={t.back}>
      <Form sender={sender} submit={t.create.submit}>
        {asks.name && (
          <Field label={t.fields.name} description={t.fields.nameHelp} error={sender.wrong.name}>
            <Input name="name" required autoComplete="nickname" maxLength={60} hideStatusIcon />
          </Field>
        )}
        <AddressField help error={sender.wrong.username} />
        <PasswordField fresh error={sender.wrong.password} refused={!!sender.no} />
        {asks.consents && (['terms', 'privacy'] as const).map((doc) => (
          <Field key={doc} error={sender.wrong[doc]}>
            <Checkbox label={t.fields[doc]} description={t.fields.pending} checked={accepted[doc]} onCheckedChange={(on) => setAccepted((a) => ({ ...a, [doc]: on === true }))} />
          </Field>
        ))}
      </Form>
      {others && <Line text={t.create.have} to="/cont/autentificare" link={t.signIn.title} />}
    </Sheet>
  );
}
