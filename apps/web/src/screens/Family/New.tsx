import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Check, Play } from 'lucide-react';
import { Button, Character, cn, type CharacterId } from '@poiana/ui';
import { useAppSound } from '@/platform/audio/appSound';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { FACES, family, play, unplayed, welcome } from '@/platform/storage/family';
import { askFor } from '@/platform/storage/turn';
import { Frame, Title } from './Frame';
import { CINE_PATH, NAMES, WHO_WORDS } from './words';

/**
 * „Copil nou”, on „Cine se joacă?”: a friend's face, then one key, and the new child is the one who plays, with a record of
 * their own. No account, no word typed, no name asked. Only the key adds anybody: a face can be changed as often as one
 * likes, and going back leaves everything as it was.
 *
 * A small child who presses everything does not fill the list: where a child was added and nobody has played as them yet,
 * the step leads there first, and a face for one more comes only when it is asked for.
 */
export function New({ to }: { to: string | null }) {
  const locale = useSettings((s) => s.locale);
  const t = WHO_WORDS[locale];
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const navigate = useNavigate();
  const { key } = useLocation();
  const sound = useAppSound();
  const [empty, setEmpty] = useState(unplayed);
  const [face, setFace] = useState<CharacterId | null>(() => empty.at(-1)?.face ?? null);
  const [said, setSaid] = useState('');
  const [going, setGoing] = useState(false);
  const once = useRef(false);
  const [free] = useState(() => { const { kids } = family(); return FACES.filter((f) => !kids.some((k) => k.face === f)); });
  const faces = empty.length ? empty.map((k) => k.face) : free;
  // (opened by its address there is nothing of the app behind it)
  const back = () => void (key === 'default' ? navigate(to ? askFor(to) : CINE_PATH, { replace: true }) : navigate(-1));
  const begin = async () => {
    if (once.current) return;
    if (!face) { setSaid(t.first); return; }
    once.current = true;
    setGoing(true); setSaid('');
    sound.hello();
    // (the face has time for one hop)
    if (!still) await new Promise((r) => setTimeout(r, 380));
    const kid = empty.find((k) => k.face === face);
    const how = await (kid ? play(kid.id) : welcome(face));
    if (how === 'away') return;                        // (their page is on its way: no second press adds a second child)
    if (how === 'here') { void navigate('/jocuri', { replace: true }); return; }
    once.current = false;
    setGoing(false);
    setSaid(how === 'last' ? '' : t[how]);
  };
  return (
    <Frame middle back={back}>
      <Title key={empty.length} className="text-center text-[length:min(2.25rem,13vw)]">{t.add}</Title>
      <p id="new-lead" className="max-w-md text-center text-body font-bold text-balance text-foreground">{empty.length ? t.free(faces.map((f) => NAMES[f])) : t.pick}</p>
      <div role="group" aria-labelledby="new-lead" className="flex max-w-lg flex-wrap justify-center gap-3 max-[22rem]:gap-2 short:max-w-none short:gap-2 sm:max-w-2xl sm:gap-4">
        {faces.map((f, i) => {
          const on = f === face;
          return (
            <button key={f} type="button" data-face={f} data-pad-start={on || (!face && i === 0) ? '' : undefined} aria-pressed={on} onClick={() => { if (!once.current) { setFace(f); setSaid(''); } }}
              className={cn('relative grid grid-cols-[minmax(0,1fr)] content-start justify-items-center gap-0.5 rounded-3xl border-4 slab-key [--dip:4px] px-1.5 pt-2 pb-1.5 short:w-20 short:border-2 short:[--dip:2px] sm:w-36', faces.length === 1 ? 'w-34' : 'w-23 max-[22rem]:w-[27vw] max-[22rem]:px-0 max-[19rem]:w-28',
                on ? '[--rim:var(--color-blue-500)] bg-info-soft' : 'bg-card hover:bg-muted', going && !on && 'opacity-50')}>
              <Character who={f} pose={going && on ? 'celebrate' : 'idle'} react={going && on ? 1 : 0} motion={!still && going && on} size={112} shadow={false} className="pointer-events-none h-auto w-full" />
              <span className="max-w-full text-body leading-tight font-black wrap-anywhere text-heading short:text-small max-[22rem]:text-small">{NAMES[f]}</span>
              {on && <span aria-hidden className="absolute -top-3 -right-3 grid size-9 place-items-center rounded-full border-4 border-background bg-blue-500 text-white short:size-7 [&_svg]:size-5"><Check strokeWidth={4} /></span>}
            </button>
          );
        })}
      </div>
      <div className="flex max-w-full flex-col items-center gap-3 short:flex-row short:flex-wrap short:justify-center short:gap-x-5">
        <Button size="lg" data-pad-main="" aria-disabled={!face || going || undefined} className="h-auto min-h-14 max-w-full py-2 whitespace-normal" leading={<Play aria-hidden />} onClick={() => void begin()}>{t.begin}</Button>
        {empty.length > 0
          ? free.length > 0 && <Button variant="ghost" size="sm" className="h-auto min-h-11 max-w-full whitespace-normal text-muted-foreground" onClick={() => { if (!once.current) { setEmpty([]); setFace(null); setSaid(''); } }}>{t.other}</Button>
          : <p className="max-w-md text-center text-small text-balance text-muted-foreground">{t.safe}</p>}
      </div>
      <p role="status" className={said ? 'max-w-md text-center text-body font-bold text-foreground' : 'sr-only'}>{said}</p>
    </Frame>
  );
}
