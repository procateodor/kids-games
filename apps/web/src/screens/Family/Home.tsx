import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { CirclePlus, KeyRound, LogOut, SmilePlus, Trash, UsersRound } from 'lucide-react';
import { Button, Checkbox, cn, type CharacterId } from '@poiana/ui';
import type { DeviceAccounts } from '@/platform/account/device';
import { useSettings } from '@/platform/settings/settingsStore';
import { FACES, KIDS_MAX, addKid, changeFace, family, page, removeAll, removeKid, type Kid, type Refusal } from '@/platform/storage/family';
import { who } from '@/platform/storage/who';
import { showToast } from '@/ui/toastStore';
import { Sheet } from './Frame';
import { Ask } from './Ask';
import { Face, FacePicker, hasCharacter, nameOf } from './Faces';
import { LINK, WRAPS, Note, useWords } from './form';
import { Played } from './Played';
import { CINE_PATH, FRESH_PATH, NAMES } from './words';

const ROW = cn(WRAPS, 'justify-start text-left');

/** The adult's corner once it is open: the children of this device, then the account. */
export function Home({ back, onClosed }: { back: DeviceAccounts; onClosed(): void }) {
  const t = useWords();
  const navigate = useNavigate();
  const trial = back.open()?.trial;
  const [ask, setAsk] = useState(false);
  const [kidsToo, setKidsToo] = useState(false);
  const say = (text: string) => showToast({ tone: 'success', text });
  const signOut = async () => { await back.signOut(); say(t.home.outDone); void navigate('/jocuri', { replace: true }); };
  const remove = async () => {
    const warn = (text: string) => showToast({ tone: 'warning', text });
    // (what could stop it is asked before anything is touched)
    if (kidsToo && family().newer) { warn(t.home.refused.newer); return; }
    if (kidsToo && !(await page.can())) { warn(t.home.refused.offline); return; }
    // the account first: should the children then not go, the page is still theirs, and says what is so
    if (!back.remove()) { warn(t.home.refused.storage); return; }
    if (kidsToo) {
      if (removeAll()) { warn(t.home.goneHalf); onClosed(); return; }
      page.load('jocuri/');
      return;
    }
    say(t.home.goneDone);
    onClosed();
  };
  return (
    <Sheet title={t.home.title} wide>
      {trial && <Note><p>{t.home.trial}</p><Button asChild size="sm" variant="primary" className={cn(WRAPS, 'min-h-11 justify-self-start')}><Link to="/cont/creare">{t.home.own}</Link></Button></Note>}
      <Kids />
      <section aria-labelledby="account-title" className="grid grid-cols-[minmax(0,1fr)] gap-2 border-t-2 border-border pt-5">
        <h2 id="account-title" className="text-h3 font-extrabold text-heading">{t.home.account}</h2>
        {!trial && <Button asChild variant="quiet" block className={ROW} leading={<KeyRound aria-hidden />}><Link to="/cont/parola-noua">{t.home.change}</Link></Button>}
        <Button variant="quiet" block className={ROW} leading={<LogOut aria-hidden />} onClick={() => void signOut()}>{t.home.out}</Button>
        <Button variant="quiet" block className={`${ROW} text-danger-text`} leading={<Trash aria-hidden />} onClick={() => { setKidsToo(false); setAsk(true); }}>{t.home.gone}</Button>
        <p className="text-caption text-muted-foreground">{trial ? t.start.truths.here : t.create.truth}</p>
      </section>
      <Ask open={ask} onClose={() => setAsk(false)} title={kidsToo ? t.home.goneAllTitle : t.home.goneTitle} body={kidsToo ? t.home.goneAllBody : t.home.goneBody} yes={kidsToo ? t.home.goneAllYes : t.home.goneYes} onYes={() => void remove()}>
        <Checkbox rowClassName="[&_span]:min-w-0 [&_span]:wrap-anywhere" label={t.home.goneKids} description={t.home.goneKidsNote} checked={kidsToo} onCheckedChange={(v) => setKidsToo(v === true)} />
      </Ask>
    </Sheet>
  );
}

/** The same children, on a page of its own: the server's account has other things on its home page. */
export function Players() {
  const t = useWords();
  return <Sheet title={t.home.title} wide back="/cont" backLabel={t.back}><Kids /></Sheet>;
}

/** The children who play on this device, then what they have played: add one, give one another face, take one off. With or without an account. In class mode nobody is added. */
export function Kids() {
  const t = useWords();
  const [{ kids }, setFamily] = useState(family);
  const locale = useSettings((s) => s.locale);
  const name = (k: Kid) => nameOf(k, kids, locale);
  /** What the faces are out for: a new child, or the child of this id. */
  const [pick, setPick] = useState<{ for: string | null } | null>(null);
  const [asked, setAsked] = useState<Kid | null>(null);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const picker = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const classroom = useSettings((s) => s.classroomMode);
  // (another tab may add or take one off meanwhile)
  useEffect(() => {
    const again = () => setFamily(family());
    window.addEventListener('storage', again);
    return () => window.removeEventListener('storage', again);
  }, []);
  useEffect(() => { if (pick) picker.current?.querySelector('button')?.focus(); }, [pick]);

  const done = (no: Refusal | null, text: string) => { setFamily(family()); setSaid(no ? { text: t.home.refused[no], bad: true } : { text }); };
  const choose = (face: CharacterId) => {
    if (pick?.for != null) done(changeFace(pick.for, face), t.home.changed);
    else { const kid = addKid(face); if (typeof kid === 'string') done(kid, ''); else done(null, t.home.added(NAMES[kid.face])); }
    setPick(null);
    requestAnimationFrame(() => add.current?.focus({ preventScroll: true }));
  };
  const remove = async () => {
    if (!asked) return;
    if (asked.id === who && !(await page.can())) { setSaid({ text: t.home.refused.offline, bad: true }); return; }
    const was = name(asked);
    const no = removeKid(asked.id);
    // (the one who plays on this page is gone: another page is needed, for whoever comes next)
    if (!no && asked.id === who) { page.load(CINE_PATH.slice(1)); return; }
    done(no, t.home.removed(was));
  };
  const free = FACES.filter((f) => !kids.some((k) => k.face === f));
  const icon = 'grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-card hover:text-foreground [&_svg]:size-5';
  return (
    <>
    <section aria-labelledby="kids-title" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="kids-title" className="text-h3 font-extrabold text-heading">{t.home.kids}</h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {kids.map((k) => (
          <li key={k.id} data-kid={k.face} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-muted p-2">
            <Face kid={k} size={48} className="size-12" />
            <span className="grid min-w-0 flex-[1_1_4rem]">
              <span className="text-body font-extrabold wrap-anywhere text-heading">{name(k)}</span>
              {/* (a child goes by the name they turned for themselves: the adult knows them by the friend they once chose) */}
              {hasCharacter(k) && kids.length > 1 && <span className="text-caption text-muted-foreground">{t.home.friend(NAMES[k.face])}</span>}
              {k.id === who && kids.length > 1 && <span className="text-caption font-bold text-muted-foreground">{t.home.now}</span>}
            </span>
            <span className="ml-auto flex">
              {/* (one with a character of their own is dressed on their page, by the child) */}
              {!hasCharacter(k) && <button type="button" className={icon} aria-label={t.home.pickOther(NAMES[k.face])} title={t.home.pickOther(NAMES[k.face])} onClick={() => { setSaid(null); setPick({ for: k.id }); }}><SmilePlus aria-hidden /></button>}
              {kids.length > 1 && <button type="button" className={icon} aria-label={t.home.remove(name(k))} title={t.home.remove(name(k))} onClick={() => { setSaid(null); setAsked(k); }}><Trash aria-hidden /></button>}
            </span>
          </li>
        ))}
      </ul>
      {kids.length === 1 && !pick && <p className="text-small text-muted-foreground">{t.home.alone}</p>}
      <p role="status" className={said ? `text-small font-bold ${said.bad ? 'text-danger-text' : 'text-success-text'}` : 'sr-only'}>{said?.text}</p>
      {pick ? (
        <div ref={picker} className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl border-2 border-border p-3 motion-safe:animate-rise">
          <p className="text-small font-extrabold text-heading">{pick.for === null ? t.home.pickNew : t.home.pickOther(NAMES[kids.find((k) => k.id === pick.for)?.face ?? 'tup'])}</p>
          <FacePicker label={t.home.pick} faces={free} onPick={choose} />
          <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => { setPick(null); requestAnimationFrame(() => add.current?.focus()); }}>{t.home.cancel}</Button>
        </div>
      ) : (
        <Row>
          {!classroom && <Button ref={add} data-pad-main={kids.length > 1 ? undefined : ''} variant={kids.length > 1 ? 'quiet' : 'primary'} disabled={kids.length >= KIDS_MAX} className={WRAPS} leading={<CirclePlus aria-hidden />} onClick={() => { setSaid(null); setPick({ for: null }); }}>{t.home.add}</Button>}
          {kids.length > 1 && <Button asChild className={WRAPS} leading={<UsersRound aria-hidden />}><Link to={CINE_PATH} data-pad-main="">{t.home.go}</Link></Button>}
        </Row>
      )}
      <Link to={FRESH_PATH} className={cn(LINK, 'justify-self-start')}>{t.fresh.link}</Link>
      {kids.length >= KIDS_MAX && <p className="text-caption text-muted-foreground">{t.home.full}</p>}
      <Ask open={!!asked} onClose={() => setAsked(null)} title={t.home.removeTitle(asked ? name(asked) : '')} body={t.home.removeBody} yes={t.home.removeYes} onYes={() => void remove()}>
        <p className="text-center text-small text-balance text-muted-foreground">{t.home.removeOr}</p>
      </Ask>
    </section>
    <Played kids={kids} />
    </>
  );
}
const Row = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap gap-3 [&>*]:min-w-0 [&>*]:flex-[1_1_min(12rem,100%)]">{children}</div>;
