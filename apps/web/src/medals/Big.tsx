import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Play, Volume2 } from 'lucide-react';
import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, GoalBar } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useAppSound } from '@/platform/audio/appSound';
import { useSpeech } from '@/platform/audio/useSpeech';
import type { GamificationData } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { Medal } from './art';
import { share, type MedalView } from './steps';
import { useMedalStore, wear } from './store';
import { wayTo } from './way';
import { MEDAL_WORDS, askFor, dayText, didFor, nameOf } from './words';

/**
 * A medal large, to look at: it turns under the finger; what it is made of, what for and since when; how it grows, all its
 * materials in a row; what comes next, with the way to it and one key straight to the run that brings it; and the key to
 * wear it.
 */
export default function Big({ m, open, onClose, data, locale, still }: { m: MedalView; open: boolean; onClose(): void; data: GamificationData; locale: Locale; still: boolean }): ReactNode {
  const w = MEDAL_WORDS[locale];
  const played = useHub((h) => h.played);
  const { days, worn } = useMedalStore();
  const voice = useSpeech(locale);
  const sound = useAppSound();
  const [now] = useState(() => Date.now());
  // it comes round once as it opens, then at each press
  const [turns, setTurns] = useState(0);
  useEffect(() => { if (open) setTurns((n) => n + 1); }, [open]);
  const name = nameOf(m, locale);
  const day = days[m.id]?.[m.step - 1];
  const did = m.made && didFor(m, data, locale);
  const ask = m.next && askFor(m, m.next.made, locale);
  const way = wayTo(m, data, played);
  const on = worn.includes(m.id);
  const line = [m.made ? w.here(name, w.made[m.made]) : name, did, ask && (m.made ? `${w.nextIs(w.made[m.next!.made])}. ${ask}` : ask)].filter(Boolean).join('. ');
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent closeLabel={w.close} data-big-medal={m.id} className="short:max-w-2xl">
        <DialogBody>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 short:grid-cols-[auto_minmax(0,1fr)] short:items-center short:gap-x-6 short:gap-y-2">
            <button type="button" aria-label={w.turn} disabled={still} onClick={() => { setTurns((n) => n + 1); sound.spin(); }}
              className="mx-auto cursor-pointer touch-manipulation rounded-full p-1 disabled:cursor-default" style={{ perspective: 700 }}>
              <motion.span className="grid" initial={false} animate={{ rotateY: still ? 0 : turns * 360 }} transition={{ type: 'spring', stiffness: 60, damping: 13 }}>
                <Medal id={m.id} made={m.made} size={160} className="h-auto w-[clamp(88px,19dvh,160px)]" />
              </motion.span>
            </button>
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 short:gap-2">
              <DialogHeader>
                <DialogTitle>{name}</DialogTitle>
                <DialogDescription className="text-foreground">
                  {m.made ? <><b className="inline-block font-extrabold text-heading first-letter:uppercase">{w.made[m.made]}</b>{` · ${did}`}{day && ` · ${dayText(day, now, locale)}`}</> : ask}
                </DialogDescription>
              </DialogHeader>
              <ul aria-label={w.steps} className="grid auto-cols-[minmax(0,2.75rem)] grid-flow-col items-center justify-center gap-2 sm:gap-3">
                {m.steps.map((made, i) => (
                  <li key={made} title={w.made[made]} data-step={made} data-won={i < m.step || undefined}>
                    <Medal id={m.id} made={made} risen={i < m.step ? undefined : i === m.step && m.next ? share(m.next) : 0} size={44} className="h-auto w-full" />
                    <span className="sr-only">{i < m.step ? w.stepWon(w.made[made]) : w.stepAsks(w.made[made], askFor(m, made, locale))}</span>
                  </li>
                ))}
              </ul>
            </div>
            {/* (a medal not won yet has said its step under its name; and one win is not a bar's worth) */}
            {m.next ? m.next.of > 1 && (
              <div style={{ ['--card' as string]: 'var(--muted)' }} className="grid grid-cols-[minmax(0,1fr)] gap-1 rounded-2xl bg-muted p-3 short:col-span-2 short:py-2">
                {m.made && <p className="text-body leading-snug font-extrabold text-heading">{`${w.nextIs(w.made[m.next.made])}. ${ask}`}</p>}
                <GoalBar value={m.next.have} max={m.next.of} label={ask!} end={<Medal id={m.id} made={m.next.made} risen={share(m.next)} size={44} className="relative -ml-2" />} />
              </div>
            ) : <p className="rounded-2xl bg-muted p-3 text-center text-body font-extrabold text-heading short:col-span-2">{m.step === m.steps.length ? w.whole : w.old}</p>}
          </div>
        </DialogBody>
        <DialogFooter className="short:grid-cols-2 short:[&>*:only-child]:col-span-2">
          {way && <Button asChild size="lg" className="h-auto min-h-14 min-w-0 py-2 whitespace-normal" data-go={m.id}><Link to={way.to}><Play aria-hidden className="fill-current" />{way.game ? w.play(way.game.title[locale]) : w.album}</Link></Button>}
          {m.made && <Button size="lg" className="h-auto min-h-14 min-w-0 py-2 whitespace-normal" variant={way ? 'quiet' : 'secondary'} data-wear="" aria-pressed={on} onClick={() => { wear(m.id); if (!on) sound.wear(); }}>{on ? w.takeOff : w.wear}</Button>}
        </DialogFooter>
        {/* (its line is kept free: as it came the whole card grew, and the key went from under the finger) */}
        {m.made && <p role="status" className="-mt-2 min-h-lh text-center text-small font-bold text-muted-foreground">{on && w.worn}</p>}
        {voice.can && (
          <button type="button" data-say="" aria-label={`${w.say}: ${line}`} onClick={() => voice.say(line)}
            className="absolute top-3 left-3 grid size-11 cursor-pointer place-items-center rounded-full bg-blue-500 text-white transition-transform active:scale-95 [&_svg]:size-6"><Volume2 aria-hidden strokeWidth={3} /></button>
        )}
      </DialogContent>
    </Dialog>
  );
}
