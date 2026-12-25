import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '@poiana/ui';
import { accounts } from '@/platform/account/load';
import { showToast } from '@/ui/toastStore';
import { Sheet } from './Frame';
import { WRAPS, AddressField, Form, Line, PasswordField, checkAddress, checkNew, useSend, useWords } from './form';
import { MailSent } from './SignIn';

/**
 * The password is lost. The server sends a message, and answers the same for every address. On the device there is no
 * message to send, and the page says so: a new account takes the old one's place, and the children lose nothing.
 */
export function Forgot() {
  const t = useWords();
  return accounts().kind === 'server' ? <ForgotByMail /> : (
    <Sheet title={t.forgot.title} lead={<><p>{t.forgot.lead}</p><p>{t.forgot.way}</p></>} back="/cont/autentificare" backLabel={t.back}>
      <StartOver />
    </Sheet>
  );
}
function StartOver() {
  const t = useWords();
  const navigate = useNavigate();
  return <Button block size="lg" data-pad-main="" className={WRAPS} onClick={() => void navigate('/cont/creare', { state: { over: true } })}>{t.forgot.over}</Button>;
}
function ForgotByMail() {
  const t = useWords();
  const typed = (useLocation().state as { email?: unknown } | null)?.email;   // (from the sign-in page, never in the address)
  const [sent, setSent] = useState(false);
  const sender = useSend((v) => ({ username: checkAddress(v.username ?? '', t.wrong) }), async (v) => {
    const a = await accounts().forgot(v.username!);
    if (a?.step === 'no') return a;
    setSent(true);
  });
  if (sent) return <MailSent title={t.forgot.mailTitle} text={t.mail.reset} />;
  return (
    <Sheet title={t.forgot.mailTitle} lead={<p>{t.forgot.mailLead}</p>} back="/cont/autentificare" backLabel={t.back}>
      <Form sender={sender} submit={t.forgot.mailSubmit}><AddressField error={sender.wrong.username} value={typeof typed === 'string' ? typed : ''} /></Form>
    </Sheet>
  );
}

/**
 * Another password. On the device: the one of now first, always, whoever is signed in, then the new one. With the
 * server: the page its message opens, with the message's token; every session ends with the change.
 */
export function Renew() {
  const t = useWords();
  const navigate = useNavigate();
  const { search } = useLocation();
  const back = accounts();
  const token = new URLSearchParams(search).get('token') ?? undefined;
  const stale = new URLSearchParams(search).has('error');
  const [address, setAddress] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const now = useSend((v) => ({ username: checkAddress(v.username ?? '', t.wrong), password: v.password ? undefined : t.wrong.empty }), async (v) => {
    const a = await back.signIn({ address: v.username!, password: v.password! });
    if (a.step === 'no') return a;
    setAddress(v.username!);
  });
  const next = useSend((v) => ({ password: checkNew(v.password ?? '', t.wrong) }), async (v) => {
    const a = await back.renew(v.password!, token);
    // (too long ago: back to the first step, which says so)
    if (a.step === 'no' && a.why === 'again') { setAddress(null); now.setNo(a); return; }
    if (a.step === 'no') return a;
    if (back.kind === 'server') { setDone(true); return; }
    showToast({ tone: 'success', text: t.renew.done });
    void navigate('/cont', { replace: true });
  });
  if (done || (back.kind === 'server' && (!token || stale))) {
    return (
      <Sheet key="done" title={t.renew.title} lead={<p role="status">{done ? t.renew.ended : stale ? t.renew.stale : t.renew.missing}</p>}>
        {done ? <Line to="/cont/autentificare" link={t.signIn.title} /> : <Line to="/cont/resetare" link={t.forgot.mailTitle} />}
      </Sheet>
    );
  }
  if (back.kind === 'device' && address === null) {
    return (
      <Sheet key="now" title={t.renew.first} lead={<p>{t.renew.firstLead}</p>} back="/cont" backLabel={t.back}>
        <Form sender={now} submit={t.renew.next}>
          <AddressField error={now.wrong.username} />
          <PasswordField label={t.fields.passwordNow} error={now.wrong.password} refused={!!now.no} />
        </Form>
      </Sheet>
    );
  }
  return (
    <Sheet key="next" title={t.renew.title} back={back.kind === 'device' ? '/cont' : undefined} backLabel={t.back}>
      <Form sender={next} submit={t.renew.submit}>
        {/* for the password manager: whose new password this is */}
        {address !== null && <input hidden readOnly name="username" autoComplete="username" value={address} />}
        <PasswordField fresh label={t.fields.newPassword} error={next.wrong.password} refused={!!next.no} />
      </Form>
    </Sheet>
  );
}
