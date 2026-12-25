import { Suspense, lazy } from 'react';
import { several } from '@/platform/storage/who';

const WhoKey = lazy(() => keys().then((m) => ({ default: m.WhoKey })));
const Foot = lazy(() => keys().then((m) => ({ default: m.Foot })));
const keys = () => import('./Keys');

/** The face of who plays, in the bar, where several children share the device; nothing at all where one does. */
export const WhoSlot = () => (several() ? <Suspense><WhoKey /></Suspense> : null);
/** The quiet row under the games' pages. Not on a child's first day (`fresh`), unless somebody else plays here too. */
export const FootSlot = ({ fresh }: { fresh: boolean }) => (fresh && !several() ? null : <Suspense><Foot className="col-span-full flex flex-wrap justify-center gap-x-4" /></Suspense>);
