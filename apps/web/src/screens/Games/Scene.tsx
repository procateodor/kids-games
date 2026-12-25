import { Suspense, lazy, type ComponentProps } from 'react';
import { cn } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { resolveTheme } from '@/platform/settings/theme';
import { SKY, phaseIn, type ThingId } from './growth';

const load = () => import('./Meadow');
let drawing: ReturnType<typeof load> | undefined;
/** Asks for the drawing: a page that opens with it asks as its own code runs, not when the picture is first shown. */
export const askForMeadow = () => (drawing ??= load());
const Meadow = lazy(() => askForMeadow().then((m) => ({ default: m.Meadow })));
const ThingArt = lazy(() => askForMeadow().then((m) => ({ default: m.ThingArt })));

/** The child's meadow, drawn by a part of its own; until that has come its place is kept, with its sky, so nothing moves. */
export function Scene({ className, ...rest }: Omit<ComponentProps<typeof Meadow>, 'dark'>) {
  const dark = resolveTheme(useSettings((s) => s.theme)) === 'dark';
  const [top, foot] = SKY[phaseIn(rest.sky, dark)][rest.sky.season];
  return (
    <Suspense fallback={<div className={cn('relative overflow-hidden', className)} style={{ background: `linear-gradient(${top}, ${foot} 72%)` }}>{rest.children}</div>}>
      <Meadow {...rest} dark={dark} className={className} />
    </Suspense>
  );
}

/** One of the meadow's things alone. */
export function Thing({ id, className }: { id: ThingId; className: string }) {
  return <Suspense fallback={<span className={className} />}><ThingArt id={id} className={className} /></Suspense>;
}
