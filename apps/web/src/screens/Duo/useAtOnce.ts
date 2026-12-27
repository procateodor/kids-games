import { useEffect, useState } from 'react';
import { useCoarsePointer } from '@/games/kit/useCoarsePointer';
import { seatsFor } from './both/seats';

/** Whether this screen has room for two who play at the same time: the pages that lead to the games for two say so. */
export function useAtOnce(): boolean {
  const coarse = useCoarsePointer();
  const read = () => seatsFor(window.innerWidth, window.innerHeight, coarse).length > 0;
  const [room, setRoom] = useState(read);
  useEffect(() => {
    const again = () => setRoom(read());
    again();
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- (the screen is read each time)
  }, [coarse]);
  return room;
}
