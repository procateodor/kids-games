import { memo, useDeferredValue, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Character, cn, type CharacterId, type Pose } from '@poiana/ui';

/** What the friends round the table are watching. */
export type Mood = 'asking' | 'wondering' | 'right' | 'almost';

/** Who stands and watches with the host and the helper of a chapter: the others of the cast, in one order. */
const ALL: readonly CharacterId[] = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];
/** While a question waits: each friend its own way of waiting, so they do not breathe as one. */
const WAITING: readonly Pose[] = ['think', 'idle', 'idle', 'think', 'idle'];
/** Below this there is no room to stand in: a friend cut in half is worse than none. */
const LEAST = 62;

/** The free height under the table's last part, and the width of the place; nothing where the page is not laid out. */
function useRoom(place: RefObject<HTMLElement | null>, stage: string): { free: number; wide: number } {
  const [room, setRoom] = useState({ free: 0, wide: 0 });
  useLayoutEffect(() => {
    const box = place.current?.parentElement;
    if (!box || typeof ResizeObserver === 'undefined') return undefined;
    const table = box.querySelector('[data-table]');
    const parts = table ? [...table.children] : [];
    const read = () => {
      const own = box.getBoundingClientRect();
      const free = parts.length ? Math.floor(own.bottom - Math.max(...parts.map((c) => c.getBoundingClientRect().bottom))) : 0;
      const wide = Math.floor(own.width);
      setRoom((was) => (was.free === free && was.wide === wide ? was : { free, wide }));
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box);
    for (const part of parts) watch.observe(part);
    return () => watch.disconnect();
  }, [place, stage]);
  return room;
}

interface AudienceProps {
  host: CharacterId;
  friend: CharacterId;
  mood: Mood;
  /** Changes with the round: the room is measured again. */
  stage: string;
  still: boolean;
  /** One of them was touched. */
  onPet(): void;
}

/**
 * The friends of the meadow standing under the table and watching the round, where the screen has room for them (a
 * tall phone, a tablet, a desktop): they wait with the child, cheer a right answer and wave after another one. They say
 * nothing and are hidden from a screen reader; one that is touched hops and beams (the table lies over them, so the
 * press is heard on the way and only where the table has nothing of its own). When the table needs the room they step out softly.
 * They answer a moment after the table: the mark on the answer pressed is painted before five friends are drawn anew.
 */
export const Audience = memo(function Audience({ host, friend, mood: moodNow, stage: stageNow, still, onPet }: AudienceProps) {
  const mood = useDeferredValue(moodNow);
  const stage = useDeferredValue(stageNow);
  const place = useRef<HTMLDivElement>(null);
  const { free, wide } = useRoom(place, stage);
  const fits = free - 14;
  const shown = fits >= LEAST;
  // (the size is kept while they step out, so nobody shrinks on the way)
  const kept = useRef(0);
  if (shown) kept.current = Math.min(fits, wide < 700 ? 76 : 132);
  const size = kept.current;
  // a right answer: they hop once, then go on cheering
  const [hops, setHops] = useState(0);
  useEffect(() => { if (mood === 'right') setHops((n) => n + 1); }, [mood, stage]);
  // (each one's own hops, by its place in the row)
  const [pets, setPets] = useState<readonly number[]>([]);
  useEffect(() => {
    const box = place.current?.parentElement;
    if (!box || !shown) return undefined;
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest('[data-table] > *, button, [data-scrim]')) return;
      const at = [...place.current!.children].findIndex((el) => {
        const r = el.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (at < 0) return;
      setPets((was) => ALL.map((_, i) => (was[i] ?? 0) + (i === at ? 1 : 0)));
      onPet();
    };
    box.addEventListener('pointerdown', down);
    return () => box.removeEventListener('pointerdown', down);
  }, [shown, onPet]);
  const others = ALL.filter((who) => who !== host && who !== friend);
  const many = size ? Math.max(2, Math.min(5, Math.floor((wide * 0.5) / (size * 0.8)))) : 0;
  const poseOf = (i: number): Pose => {
    if (mood === 'right') return i % 2 ? 'celebrate' : 'cheer';
    if (mood === 'almost') return 'wave';
    return mood === 'wondering' ? 'think' : WAITING[i % WAITING.length]!;
  };
  return (
    <div ref={place} aria-hidden data-audience={shown ? many : 0}
      className={cn('pointer-events-none absolute inset-x-0 bottom-2 flex items-end justify-center transition-[opacity,translate] duration-300', shown ? 'opacity-100' : 'translate-y-6 opacity-0')}>
      {others.slice(0, many).map((who, i) => (
        <Character key={who} who={who} size={size * (i % 2 ? 0.88 : 1)} motion={!still && shown} react={hops + (pets[i] ?? 0)} pose={poseOf(i)}
          expression={mood === 'almost' ? 'happy' : undefined} flip={i >= many / 2} className="-mx-1 shrink-0" />
      ))}
    </div>
  );
});

/** Eight sparks that fly out from the right answer's badge, once: a short way, and gone in half a second. */
export function Burst({ still }: { still: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (still || !root.current) return;
    [...root.current.children].forEach((el, i) => {
      if (typeof el.animate !== 'function') return;
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const far = i % 2 ? 34 : 46;
      const at = (k: number, scale: number) => `translate(calc(-50% + ${Math.cos(a) * far * k}px), calc(-50% + ${Math.sin(a) * far * k}px)) scale(${scale})`;
      el.animate([
        { transform: at(0, 0.2), opacity: 1 },
        { transform: at(0.8, 1), opacity: 1, offset: 0.55 },
        { transform: at(1, 0.2), opacity: 0 },
      ], { duration: 620, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    });
  }, [still]);
  return (
    <span ref={root} aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 8 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={cn('absolute top-1/2 left-1/2 opacity-0', i % 2 ? 'size-3 text-gold-500' : 'size-4 text-green-500')}>
          <path d="M12 1.5c1.6 6.6 3.9 8.9 10.5 10.5-6.6 1.6-8.9 3.9-10.5 10.5C10.4 15.9 8.1 13.6 1.5 12 8.1 10.4 10.4 8.1 12 1.5Z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
