import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { AtSign, KeyRound, Mail, Phone, Smartphone } from 'lucide-react';
import { Button, Field, Input } from '@poiana/ui';
import { accounts } from '@/platform/account/load';
import type { Answer, No } from '@/platform/account/types';
import { WAYS, type Way } from '@/platform/account/ways';
import { useSettings } from '@/platform/settings/settingsStore';
import { Sheet } from './Frame';
import { FRESH_PATH } from './words';
import { WRAPS, AddressField, Form, LINK, Line, PasswordField, checkAddress, useSend, useWords } from './form';

/** Where to go after signing in: only a page of the adult area of this app (no other origin, no protocol-relative path). */
export const returnTo = (v: string | null) => (v && /^\/(cont|scoala|conecteaza|planuri|admin)(\/[\w-]*)*(\?[\w=&%-]*)?$/.test(v) ? v : '/cont');

const SIGN = { key: KeyRound, mail: Mail, globe: AtSign, device: Smartphone, phone: Phone };
/** Leaving for a provider's page (apart, so tests can stand in for the browser). */
export const leave = { to: (url: string) => { window.location.assign(url); } };

/**
 * Sign in: the password, and under it the other ways that work here (none on the device). Whatever a way answers, the
 * page draws the step it asks for: digits, the old account's password, a message on its way. `coming`: the page a
 * provider sends back to.
 */
export function SignIn({ coming = false }: { coming?: boolean }) {
  const t = useWords();
  const locale = useSettings((s) => s.locale);
  const navigate = useNavigate();
  const { search } = useLocation();
  const back = accounts();
  const [way, setWay] = useState<Way | null>(null);
  const [step, setStep] = useState<Exclude<Answer, No> | null>(null);
  const [others, setOthers] = useState<readonly Way[]>([]);
  const [address, setAddress] = useState('');
  const goOn = () => { void navigate(coming ? '/cont' : returnTo(new URLSearchParams(search).get('inapoi')), { replace: true }); };
  /** What comes after an answer; a refusal is given back to the form that asked. */
  const after = (a: Answer): No | null => {
    if (a.step === 'no') return a;
    if (a.step === 'in') goOn();
    else if (a.step === 'away') leave.to(a.url);
    else setStep(a);
    return null;
  };
  const sender = useSend(
    (v) => ({ username: checkAddress(v.username ?? '', t.wrong), password: v.password ? undefined : t.wrong.empty }),
    async (v) => after(await back.signIn({ address: v.username!, password: v.password! })),
  );

  useEffect(() => {
    if (back.open()) { goOn(); return; }
    let here = true;
    void back.ways().then((ids) => { if (here) setOthers(WAYS.filter((w) => w.id !== 'password' && ids.includes(w.id))); });
    if (coming) void back.back(search).then((a) => { if (here) sender.setNo(after(a)); });
    return () => { here = false; };
    // once, as the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (step?.step === 'mail') return <MailSent text={t.mail.link} />;
  if (step?.step === 'code') return <Code from={step.from} after={after} />;
  if (step?.step === 'link') return <Join after={after} />;
  if (way) return <PhoneNumber way={way} after={after} />;

  const begin = async (w: Way) => {
    if (w.needs === 'phone') { setWay(w); return; }
    sender.setNo(null);
    if (w.needs) {
      const bad = checkAddress(address.trim(), t.wrong);
      sender.setWrong({ username: bad });
      if (bad) { sender.form.current?.querySelector<HTMLInputElement>('[name="username"]')?.focus(); return; }
    }
    sender.setNo(after(await back.begin(w.id, address.trim())));
  };
  return (
    <Sheet title={t.signIn.title} lead={back.kind === 'server' && <p>{t.signIn.adults}</p>}>
      <div onInput={(e) => { const i = e.target as HTMLInputElement; if (i.name === 'username') setAddress(i.value); }}>
        <Form sender={sender} submit={t.signIn.submit}>
          <AddressField error={sender.wrong.username} />
          <PasswordField error={sender.wrong.password} refused={!!sender.no} />
        </Form>
      </div>
      {others.length > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <p className="flex items-center gap-3 text-caption font-bold text-muted-foreground before:h-0.5 before:flex-1 before:bg-border after:h-0.5 after:flex-1 after:bg-border">{t.signIn.or}</p>
          {others.map((w) => {
            const Sign = SIGN[w.sign];
            return <Button key={w.id} variant="quiet" block data-way={w.id} className={WRAPS} leading={<Sign aria-hidden />} onClick={() => void begin(w)}>{w.name[locale]}</Button>;
          })}
        </div>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] justify-items-start">
        <Link to="/cont/resetare" state={back.kind === 'server' ? { email: address.trim() } : undefined} className={LINK}>{t.signIn.forgot}</Link>
        {back.kind === 'device' && <Link to={FRESH_PATH} className={LINK}>{t.fresh.link}</Link>}
        {back.kind === 'server' && <Line text={t.signIn.none} to="/cont/creare" link={t.signIn.create} />}
        {back.kind === 'server' && <Line text={t.signIn.board} to="/conecteaza" link={t.signIn.boardLink} />}
      </div>
    </Sheet>
  );
}

/** Where a provider sends the page back to. */
export const ComeBack = () => <SignIn coming />;

interface NextProps { after(a: Answer): No | null }

/** The digits of the authenticator app, or of the message sent to the phone. */
function Code({ from, after }: NextProps & { from: 'app' | 'phone' }) {
  const t = useWords();
  const sender = useSend((v) => ({ code: /^\d{6}$/.test(v.code?.trim() ?? '') ? undefined : t.wrong.code }), async (v) => after(await accounts().code(v.code!.trim())));
  return (
    <Sheet title={t.signIn.codeTitle[from]} lead={<p>{t.signIn.codeIntro[from]}</p>}>
      <Form sender={sender} submit={t.signIn.codeSubmit}>
        <Field label={t.fields.code[from]} description={t.fields.codeHelp} error={sender.wrong.code}>
          <Input name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={7} hideStatusIcon aria-describedby={sender.no ? 'refusal' : undefined} />
        </Field>
      </Form>
    </Sheet>
  );
}

/** An account with this address was made another way: its password, once, ties the two. */
function Join({ after }: NextProps) {
  const t = useWords();
  const sender = useSend((v) => ({ password: v.password ? undefined : t.wrong.empty }), async (v) => after(await accounts().link(v.password!)));
  return (
    <Sheet title={t.signIn.linkTitle} lead={<p>{t.signIn.linkIntro}</p>}>
      <Form sender={sender} submit={t.signIn.linkSubmit}><PasswordField error={sender.wrong.password} refused={!!sender.no} /></Form>
    </Sheet>
  );
}

function PhoneNumber({ way, after }: NextProps & { way: Way }) {
  const t = useWords();
  const sender = useSend((v) => ({ phone: v.phone?.trim() ? undefined : t.wrong.empty }), async (v) => after(await accounts().begin(way.id, v.phone!.trim())));
  return (
    <Sheet title={t.signIn.phoneTitle}>
      <Form sender={sender} submit={t.signIn.phoneSubmit}>
        <Field label={t.fields.phone} error={sender.wrong.phone}><Input name="phone" required type="tel" autoComplete="tel" hideStatusIcon /></Field>
      </Form>
    </Sheet>
  );
}

/** A message is on its way. After a sign-up it may be sent again. */
export function MailSent({ text, title, again }: { text: string; title?: string; again?: string }) {
  const t = useWords();
  const [sent, setSent] = useState(false);
  return (
    <Sheet title={title ?? t.mail.title} lead={<p>{text}</p>}>
      {sent && <p role="status" className="text-small font-bold text-foreground">{t.mail.sent}</p>}
      {again && <Button variant="quiet" block className={WRAPS} onClick={() => { void accounts().resend(again).then(() => setSent(true)); }}>{t.mail.again}</Button>}
      <Line to="/cont/autentificare" link={t.signIn.title} />
    </Sheet>
  );
}

/** After a sign-up with the server: look in the inbox. */
export function CheckEmail() {
  const t = useWords();
  const email = (useLocation().state as { email?: string } | null)?.email;
  return <MailSent text={t.mail.confirm} again={email} />;
}
