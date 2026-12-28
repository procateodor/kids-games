import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { Check, Lock, Plus } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { useAppSound } from '@/platform/audio/appSound';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useStrayPress } from '@/games/kit/strayPress';
import { family, hasRoom, makeWay, page, play, type Kid } from '@/platform/storage/family';
import { askFor, asks, wanted } from '@/platform/storage/turn';
import { who } from '@/platform/storage/who';
import { KidFace, nameOf } from './Faces';
import { Frame, Title } from './Frame';
import { New } from './New';
import { CINE_PATH, CONT_PATH, NAMES, NEW_PATH, WHO_WORDS } from './words';

/**
 * „Cine se joacă?”: the children's own page, faces only. A press on one is all there is to do, and nothing needs to be
 * read. The one who plays now is marked; a press on that face goes back to the games.
 *
 * The games open here when nobody has been at them for a while (app/router.tsx, `turn`): the one who played last is marked,
 * there is no way past the faces, and one press leads on to the page that was asked for.
 *
 * Last comes the place for a new child, as long as there is room: a step of its own (New.tsx), so that press adds nobody.
 */
export function Who() {
  const to = wanted(useSearchParams()[0].toString());
  const { pathname } = useLocation();
  const adults = useSettings((s) => !s.classroomMode);
  if (`${pathname}/`.startsWith(NEW_PATH) && adults && hasRoom()) return <New to={to} />;
  // (built anew for each question: from here back to the games it is asked on this very page, which knew of none)
  return <Faces key={to ?? ''} to={to} />;
}

const TILE = 'relative grid h-full content-start grid-cols-[minmax(0,1fr)] justify-items-center gap-1 rounded-3xl border-4 slab-key [--dip:4px] px-2 pt-3 pb-2 max-[19rem]:w-28 short:w-20 short:min-[50rem]:w-28 short:px-0.5 short:border-2 short:[--dip:2px] short:pt-1.5 sm:w-44';
/** (two are all there is on the page: as large as a phone lets them be) */
const wide = (places: number) => (places === 2 ? 'w-[min(10.5rem,40vw)] sm:w-52' : 'w-34');

function Faces({ to }: { to: string | null }) {
  const locale = useSettings((s) => s.locale);
  const t = WHO_WORDS[locale];
  const adults = useSettings((s) => !s.classroomMode);
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const navigate = useNavigate();
  const [kids, setKids] = useState(() => family().kids);
  const [picked, setPicked] = useState<string | null>(null);
  const plus = adults && hasRoom();
  const places = kids.length + Number(plus);
  const [said, setSaid] = useState('');
  const [asked] = useState(() => !!to && asks());
  // (when asked, the one who played last on the device: another tab may have been theirs)
  const [marked] = useState(() => (asked ? family().now : who));
  const [shown, setShown] = useState(!to || asked);
  const leaving = useRef(false);
  // (the tapping on a card or a chest goes on for a moment after the question has taken its place: it chooses nobody)
  const dropStray = useStrayPress(false);
  // (answered already: in another tab, or before this page was loaded once more)
  const settle = useCallback(() => {
    if (!to || asks() || leaving.current) return;
    if (family().now === who) { void navigate(to, { replace: true }); return; }
    leaving.current = true;
    void makeWay(() => page.load(to.slice(1))).then((how) => {
      leaving.current = false;
      // (the other child's page cannot come: the faces do, so the one who is here can go on)
      if (how !== 'away') { setShown(true); setSaid(t[how]); }
    });
  }, [to, navigate, t]);
  useEffect(() => { settle(); window.addEventListener('storage', settle); return () => window.removeEventListener('storage', settle); }, [settle]);
  const sound = useAppSound();
  const choose = async ({ id }: Kid) => {
    if (picked !== null) return;
    setPicked(id); setSaid('');
    sound.hello();
    // (the face has time for one hop)
    if (!still) await new Promise((r) => setTimeout(r, 380));
    const how = await play(id, to ?? undefined);
    if (how === 'here') { void navigate(to ?? '/jocuri', { replace: !!to }); return; }
    if (how === 'away') return;
    setPicked(null); setKids(family().kids); setSaid(t[how]);
  };
  if (!shown) return <div className="boot" />;
  return (
    <Frame middle back={!to}>
      <Title className="text-center text-[length:min(2.25rem,13vw)]">{t.title}</Title>
      <ul onClickCapture={asked ? dropStray : undefined} className={cn('flex flex-wrap justify-center gap-3 sm:gap-5 short:max-w-none short:gap-2', places === 4 ? 'max-w-md lg:max-w-3xl' : 'max-w-2xl')}>
        {/* (four: in a row, or two and two; three and one alone under them looked like a mistake) */}
        {kids.map((k) => {
          const now = k.id === marked;
          const name = nameOf(k, kids, locale);
          return (
            <li key={k.id}>
              <button type="button" data-kid={k.face} data-pad-start={now ? '' : undefined} aria-current={now || undefined} aria-label={now ? `${name}, ${asked ? t.last : t.now}` : name}
                aria-disabled={picked !== null || undefined} onClick={() => void choose(k)}
                className={cn(TILE, wide(places),
                  now ? '[--rim:var(--color-blue-500)] bg-info-soft' : 'bg-card hover:bg-muted', picked !== null && picked !== k.id && 'opacity-50')}>
                <KidFace kid={k} size={136} chosen={picked === k.id} still={still} className="h-auto w-full" />
                <span className={cn('max-w-full font-black text-heading wrap-anywhere short:text-small', name === NAMES[k.face] ? 'text-h3' : 'text-body leading-tight')}>{name}</span>
                {now && <span aria-hidden className="absolute -top-3 -right-3 grid size-9 place-items-center rounded-full border-4 border-background bg-blue-500 text-white short:size-7 [&_svg]:size-5"><Check strokeWidth={4} /></span>}
              </button>
            </li>
          );
        })}
        {plus && (
          <li>
            <Link to={to ? askFor(to).replace(CINE_PATH, NEW_PATH) : NEW_PATH} data-new-kid="" aria-disabled={picked !== null || undefined} onClick={(e) => { if (picked !== null) e.preventDefault(); }}
              className={cn(TILE, wide(places), 'bg-card hover:bg-muted', picked !== null && 'opacity-50')}>
              <span aria-hidden className="grid aspect-square w-full place-items-center"><span className="grid size-[72%] place-items-center rounded-full border-4 border-dashed border-border-strong text-muted-foreground [&_svg]:size-1/2"><Plus strokeWidth={3.5} /></span></span>
              <span className="max-w-full text-center text-h3 font-black text-heading wrap-anywhere short:max-w-[80%] short:text-small short:leading-tight">{t.add}</span>
            </Link>
          </li>
        )}
      </ul>
      <p role="status" className={said ? 'max-w-md text-center text-body font-bold text-foreground' : 'sr-only'}>{said}</p>
      {adults && <Button asChild variant="ghost" size="sm" className="h-auto min-h-11 max-w-full whitespace-normal text-muted-foreground" leading={<Lock aria-hidden />}><Link to={CONT_PATH}>{t.adults}</Link></Button>}
    </Frame>
  );
}
