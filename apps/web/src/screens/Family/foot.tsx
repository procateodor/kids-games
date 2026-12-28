import { Suspense, lazy } from 'react';
import { several } from '@/platform/storage/who';

const Foot = lazy(async () => ({ default: (await import('./Keys')).Foot }));

/** The quiet row under the games' pages. Not on a child's first day (`fresh`), unless somebody else plays here too. */
export const FootSlot = ({ fresh, me }: { fresh: boolean; me?: boolean }) => (fresh && !several() ? null : <Suspense><Foot me={me} className="col-span-full flex flex-wrap justify-center gap-x-4" /></Suspense>);
