import { memo } from 'react';
import { Character } from '@poiana/ui';
import { isFriend, type FaceId, type FriendId, type ThingId } from '../engine/types';

/*
 * What a card shows (D-163). A friend is the library's own `Character`, still unless the card asks for life (a pair
 * just found). A friend's thing is drawn here, on the same 120 × 120 box and to the cast's recipe: a few thick rounded
 * shapes in flat tones, what lies behind one tone darker, no outlines, no gradients. The colours are the palette's
 * own variables, so they are the same in every theme, as the cast's are.
 */

const c = (token: string) => `var(--color-${token})`;

/** Each friend's colour, for the stripe that ties a friend's card to their thing's. */
export const FRIEND_COLOR: Record<FriendId, string> = {
  tup: c('fur-500'), martinel: c('bronze-600'), ilinca: c('green-500'), oac: c('green-300'), mimi: c('pink-500'), nori: c('blue-300'), sori: c('yellow-500'),
};

const PETALS = Array.from({ length: 12 }, (_, i) => i * 30);

const THING_ART: Record<ThingId, React.ReactNode> = {
  // the rabbit's carrot: a fat root leaning to the right under three leaves
  carrot: (
    <g transform="rotate(32 60 64)">
      <ellipse cx="48" cy="27" rx="6" ry="14" transform="rotate(-30 48 27)" fill={c('green-700')} />
      <ellipse cx="72" cy="27" rx="6" ry="14" transform="rotate(30 72 27)" fill={c('green-700')} />
      <ellipse cx="60" cy="23" rx="6.500" ry="16" fill={c('green-500')} />
      <path d="M37 47C37 33 83 33 83 47C83 70 68 98 60 112C52 98 37 70 37 47Z" fill={c('orange-500')} />
      <path d="M45 55h11M65 68h9M51 82h8" fill="none" stroke={c('orange-700')} strokeWidth="4.500" strokeLinecap="round" />
    </g>
  ),
  // the bear's honey: a clay pot, the honey running over its rim
  honey: (
    <>
      <path d="M28 58C28 48 92 48 92 58V82C92 99 79 107 60 107C41 107 28 99 28 82Z" fill={c('bronze-600')} />
      <rect x="23" y="38" width="74" height="17" rx="8.500" fill={c('gold-700')} />
      <path d="M31 40C31 30 89 30 89 40V60C89 67 80 67 80 60C80 72 68 72 68 62C68 80 53 80 53 62C53 68 44 68 44 62C44 66 31 68 31 58Z" fill={c('gold-500')} />
      <rect x="45" y="82" width="30" height="15" rx="7.500" fill={c('bronze-500')} />
    </>
  ),
  // the caterpillar's leaf: two halves about a rib, its stalk below
  leaf: (
    <g transform="rotate(-32 60 62)">
      <path d="M60 14C92 32 96 72 60 102C24 72 28 32 60 14Z" fill={c('green-500')} />
      <path d="M60 14C92 32 96 72 60 102Z" fill={c('green-300')} />
      <path d="M60 32V114M60 54l15-11M60 74l17-12M60 54l-15-11M60 74l-17-12" fill="none" stroke={c('green-700')} strokeWidth="4.500" strokeLinecap="round" />
    </g>
  ),
  // the frog's lily pad: a round leaf with its notch, a water lily on it
  lily: (
    <>
      <path d="M60 74L104 62A46 31 0 1 1 86 48Z" fill={c('green-500')} />
      <ellipse cx="52" cy="82" rx="24" ry="12" fill={c('green-300')} />
      <g transform="translate(52 62)">
        <ellipse cx="0" cy="-12" rx="8" ry="15" transform="rotate(-42)" fill={c('pink-600')} />
        <ellipse cx="0" cy="-12" rx="8" ry="15" transform="rotate(42)" fill={c('pink-600')} />
        <ellipse cx="0" cy="-13" rx="8.500" ry="16" fill={c('pink-500')} />
        <ellipse cx="0" cy="-1" rx="17" ry="7" fill={c('pink-500')} />
        <circle cx="0" cy="-4" r="5.500" fill={c('yellow-500')} />
      </g>
    </>
  ),
  // the heart's bow: two loops, a knot and two tails
  bow: (
    <g transform="translate(60 56)">
      <path d="M-7 4L-25 44L-10 36L-3 48L5 6Z" fill={c('red-600')} />
      <path d="M7 4L25 44L10 36L3 48L-5 6Z" fill={c('red-600')} />
      <path d="M0 0C-12-28-50-26-48 0C-50 26-12 28 0 0Z" fill={c('red-500')} />
      <path d="M0 0C12-28 50-26 48 0C50 26 12 28 0 0Z" fill={c('red-500')} />
      <rect x="-10.500" y="-13" width="21" height="26" rx="9.500" fill={c('red-600')} />
    </g>
  ),
  // the cloud's raindrop
  drop: (
    <g transform="translate(60 66) scale(7.400)">
      <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" fill={c('blue-500')} />
      <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" fill={c('blue-100')} />
    </g>
  ),
  // the sun's sunflower: two rings of petals about a dark middle, on its stalk
  sunflower: (
    <>
      <rect x="56.500" y="66" width="7" height="46" rx="3.500" fill={c('green-700')} />
      <path d="M61 98C70 84 86 86 89 93C82 103 69 103 61 98Z" fill={c('green-500')} />
      <g fill={c('orange-500')}>{PETALS.map((deg) => <ellipse key={deg} cx="60" cy="24" rx="6.500" ry="12" transform={`rotate(${deg + 15} 60 48)`} />)}</g>
      <g fill={c('yellow-500')}>{PETALS.map((deg) => <ellipse key={deg} cx="60" cy="25" rx="6.500" ry="12" transform={`rotate(${deg} 60 48)`} />)}</g>
      <circle cx="60" cy="48" r="16" fill={c('gold-700')} />
      <circle cx="60" cy="48" r="9" fill={c('bronze-600')} />
    </>
  ),
};

/** A friend's thing, drawn on the cast's own box. */
function Thing({ kind, size }: { kind: ThingId; size: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden focusable="false" data-thing={kind} className="shrink-0 overflow-visible select-none">
      {THING_ART[kind]}
    </svg>
  );
}

/**
 * A card's picture, `size` px square: a friend or a thing. `lively` lets a friend move (a card lying face down, or
 * only being looked at, keeps still: twenty-four friends breathing at once would be work on every frame for nothing);
 * raising `cheer` makes the friend hop once.
 */
export const Face = memo(function Face({ face, size, lively = false, cheer = 0 }: { face: FaceId; size: number; lively?: boolean; cheer?: number }) {
  if (isFriend(face)) return <Character who={face} size={size} motion={lively} shadow={false} react={cheer} pose={lively ? 'cheer' : 'idle'} />;
  return <Thing kind={face} size={size} />;
});
