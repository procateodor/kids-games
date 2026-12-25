import { Suspense, lazy } from 'react';
import { several } from '@/platform/storage/who';

const WhoKey = lazy(async () => ({ default: (await import('./Keys')).WhoKey }));

/** The face of who plays, in the bar, where several children share the device; nothing at all where one does. (In the first load, so nothing else is: foot.tsx.) */
export const WhoSlot = () => (several() ? <Suspense><WhoKey /></Suspense> : null);
