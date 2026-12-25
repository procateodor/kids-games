import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Check, Lock } from 'lucide-react';
import { Button, Character, cn } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { family, play, type Kid } from '@/platform/storage/family';
import { who } from '@/platform/storage/who';
import { Frame, Title } from './Frame';
import { CONT_PATH, NAMES, WHO_WORDS } from './words';

/**
 * „Cine se joacă?”: the children's own page, faces only. A press on one is all there is to do, and nothing needs to be
 * read. The one who plays now is marked; a press on that face goes back to the games.
 */
export function Who() {
  const t = WHO_WORDS[useSettings((s) => s.locale)];
  const adults = useSettings((s) => !s.classroomMode);
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const navigate = useNavigate();
  const [kids, setKids] = useState(() => family().kids);
  const [picked, setPicked] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const choose = async ({ id }: Kid) => {
    if (picked !== null) return;
    setPicked(id); setSaid('');
    // (the friend has time for one hop)
    if (!still) await new Promise((r) => setTimeout(r, 380));
    const how = await play(id);
    if (how === 'here') { void navigate('/jocuri'); return; }
    if (how === 'away') return;
    setPicked(null); setKids(family().kids); setSaid(t[how]);
  };
  return (
    <Frame>
      <Title className="text-center text-[length:min(2.25rem,13vw)]">{t.title}</Title>
      <ul className="flex max-w-2xl flex-wrap justify-center gap-3 sm:gap-5 short:max-w-none short:gap-2">
        {kids.map((k) => {
          const now = k.id === who;
          return (
            <li key={k.id}>
              <button type="button" data-kid={k.face} data-pad-start={now ? '' : undefined} aria-current={now || undefined} aria-label={now ? `${NAMES[k.face]}, ${t.now}` : NAMES[k.face]}
                aria-disabled={picked !== null || undefined} onClick={() => void choose(k)}
                className={cn('relative grid w-34 grid-cols-[minmax(0,1fr)] justify-items-center gap-1 rounded-3xl border-4 border-b-8 px-2 pt-3 pb-2 transition-[background-color,border-color,opacity,translate] duration-150 active:translate-y-1 active:border-b-4 active:mb-1 max-[19rem]:w-28 short:w-20 short:min-[50rem]:w-28 short:px-0.5 short:border-2 short:border-b-4 short:pt-1.5 sm:w-44',
                  now ? 'border-green-500 bg-success-soft' : 'border-border-strong bg-card hover:bg-muted', picked !== null && picked !== k.id && 'opacity-50')}>
                <Character who={k.face} pose={picked === k.id ? 'celebrate' : 'idle'} react={picked === k.id ? 1 : 0} motion={!still && picked === k.id} size={136} shadow={false} className="pointer-events-none h-auto w-full" />
                <span className="text-h3 font-black text-heading short:text-small">{NAMES[k.face]}</span>
                {now && <span aria-hidden className="absolute -top-3 -right-3 grid size-9 place-items-center rounded-full border-4 border-background bg-green-600 text-white short:size-7 [&_svg]:size-5"><Check strokeWidth={4} /></span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className={said ? 'max-w-md text-center text-body font-bold text-foreground' : 'sr-only'}>{said}</p>
      {adults && <Button asChild variant="ghost" size="sm" className="h-auto min-h-11 max-w-full whitespace-normal text-muted-foreground" leading={<Lock aria-hidden />}><Link to={CONT_PATH}>{t.adults}</Link></Button>}
    </Frame>
  );
}
