import { Suspense, lazy } from 'react';
import { several } from '@/platform/storage/who';

const WhoKey = lazy(() => import('./WhoKey'));

/** The face of who plays, in the bar, where several children share the device; nothing at all where one does. */
export const WhoSlot = () => (several() ? <Suspense><WhoKey /></Suspense> : null);
