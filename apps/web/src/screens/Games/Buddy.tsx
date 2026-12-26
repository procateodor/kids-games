import { useState } from 'react';
import { Character, type CharacterId, type Pose } from '@poiana/ui';

/** A friend in the meadow: pressed, they hop and beam (an extra for a finger or a mouse; what matters is said elsewhere). `hops` raised by one makes them hop for something pressed beside them. */
export function Buddy({ who, pose, size, still, hops: led = 0, className }: { who: CharacterId; pose: Pose; size: number; still: boolean; hops?: number; className?: string }) {
  const [hops, setHops] = useState(0);
  return (
    <span role="presentation" data-buddy={who} className="block cursor-pointer" onClick={() => setHops((n) => n + 1)}>
      <Character who={who} pose={pose} size={size} motion={!still} react={hops + led} className={className} />
    </span>
  );
}
