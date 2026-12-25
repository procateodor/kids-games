import { Suspense, lazy } from 'react';
import { several } from '@/platform/storage/who';

const WhoKey = lazy(async () => ({ default: (await import('./Keys')).WhoKey }));

/** Where the bar has room for it. Its place is kept while it comes, so the keys beside it stay put. */
export const WHO_PLACE = 'max-[22.4rem]:hidden max-lg:short:hidden';

/** The face of who plays, in the bar, where several children share the device; nothing at all where one does. (In the first load, so nothing else is: foot.tsx.) */
export const WhoSlot = () => (several() ? <Suspense fallback={<span aria-hidden className={`size-10 ${WHO_PLACE}`} />}><WhoKey /></Suspense> : null);
