import type { ReactNode } from 'react';
import { GLOSS, Sticker, StickerBorder, circlePath, signBox } from './art';

/*
 * The quest icons (original art, D-128 icons v2), built from `Sticker` like the stat icons so the whole set is one
 * family: same 24 × 24 grid, white border, darker lip, a face with soft corners, one facet, one highlight. Decoration
 * only (aria-hidden); the quest's title says what it is.
 */
function Flat({ className = 'size-6', box, children }: { className?: string; /** Its viewBox, cut to its ink (`signBox`). */ box: string; children: ReactNode }) {
  return <svg viewBox={box} aria-hidden className={`shrink-0 overflow-visible ${className}`}>{children}</svg>;
}

const APPLE = 'M12 7.4c-1.6-1.2-3.4-1.5-5-.9C4.3 7.6 3.3 10.8 4 14.1c.8 3.8 3.5 6.5 6 6.5.8 0 1.3-.4 2-.4s1.2.4 2 .4c2.5 0 5.2-2.7 6-6.5.7-3.3-.3-6.5-3-7.6-1.6-.6-3.4-.3-5 .9Z';
const LEAF = 'M12.6 6.4c.3-2.2 1.7-3.6 3.9-3.8-.2 2.2-1.7 3.6-3.9 3.8Z';
const SPARK = 'M12 2.6c.7 4.2 2.8 6.8 7.3 7.9.5.1.5.9 0 1-4.5 1.1-6.6 3.7-7.3 7.9-.1.5-.9.5-1 0-.7-4.2-2.8-6.8-7.3-7.9-.5-.1-.5-.9 0-1 4.5-1.1 6.6-3.7 7.3-7.9.1-.5.9-.5 1 0Z';
const DISC = circlePath(12, 11.6, 9);
const DISC_BOX = signBox(2, 1.6, 22, 22.6);
const RULER = 'M3.8 15.2 15.2 3.8a1.6 1.6 0 0 1 2.3 0l2.7 2.7a1.6 1.6 0 0 1 0 2.3L8.8 20.2a1.6 1.6 0 0 1-2.3 0l-2.7-2.7a1.6 1.6 0 0 1 0-2.3Z';
const CHEVRON = 'M4.6 13.2 12 6.2l7.4 7a1.8 1.8 0 0 1-2.5 2.6L12 11.2l-4.9 4.6a1.8 1.8 0 0 1-2.5-2.6Z';
const CUP = 'M6.6 3.2h10.8v6.4a5.4 5.4 0 0 1-10.8 0Z';
const STEM = 'M10.6 13.6h2.8v4.4h-2.8Z';
const BASE = 'M8 17.4h8a1.4 1.4 0 0 1 1.4 1.4v.6a1.2 1.2 0 0 1-1.2 1.2H7.8a1.2 1.2 0 0 1-1.2-1.2v-.6A1.4 1.4 0 0 1 8 17.4Z';

const CARD = 'M10.4 6.2h7.4a2 2 0 0 1 2 2v9.2a2 2 0 0 1-2 2h-7.4a2 2 0 0 1-2-2V8.2a2 2 0 0 1 2-2Z';
const CARD_BACK = 'M5.6 3.4h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z';
const SHIRT = 'M8.6 3.6c1 1.6 5.8 1.6 6.8 0l4.7 2.5c.5.3.7.9.4 1.4l-1.5 3c-.3.5-.8.7-1.3.5l-1-.4v8c0 .7-.6 1.3-1.3 1.3H8.6c-.7 0-1.3-.6-1.3-1.3v-8l-1 .4c-.5.2-1 0-1.3-.5l-1.5-3c-.3-.5-.1-1.1.4-1.4Z';
const STAR = 'M12 8.2l1.2 2.4 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4Z';

/** Two games' cards: different games in a day. */
export function GamesIcon() {
  return (
    <Flat box={signBox(2.6, 2.4, 20.8, 21.4)}>
      <StickerBorder d={[CARD_BACK, CARD]} />
      <Sticker border={false} d={CARD_BACK} edge="fill-blue-700 stroke-blue-700" face="fill-blue-500 stroke-blue-500" />
      <Sticker border={false} d={CARD} edge="fill-orange-700 stroke-orange-700" face="fill-orange-500 stroke-orange-500">
        <path className="fill-white" d="M12.3 9.7c0-.6.6-.9 1.1-.6l3.7 2.7c.5.3.5 1 0 1.3l-3.7 2.7c-.5.3-1.1 0-1.1-.6Z" />
      </Sticker>
    </Flat>
  );
}

/** A shirt: something new for the child's character. */
export function ShirtIcon() {
  return (
    <Flat box={signBox(2.36, 2.6, 21.64, 21.9)}>
      <Sticker d={SHIRT} edge="fill-purple-700 stroke-purple-700" face="fill-purple-500 stroke-purple-500">
        <path className="fill-gold-300" d="M7.3 12.6h9.4v2.3H7.3Z" />
      </Sticker>
    </Flat>
  );
}

/** A star in a ring that comes round: a level once more. */
export function AgainIcon() {
  return (
    <Flat box={DISC_BOX}>
      <Sticker d={DISC} edge="fill-green-700 stroke-green-700" face="fill-green-500 stroke-green-500">
        <path className="fill-none stroke-white" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" d="M17.7 9.5a6.2 6.2 0 1 0 .4 3M18.2 6.6l-.4 3.2-3-.6" />
        <path className="fill-white" d={STAR} transform="translate(2.4 2.3) scale(.8)" />
      </Sticker>
    </Flat>
  );
}

export function AppleIcon() {
  return (
    <Flat box={signBox(2.78, 1.6, 21.22, 22.6)}>
      <StickerBorder d={[LEAF, APPLE]} />
      <Sticker border={false} d={LEAF} edge="fill-green-700 stroke-green-700" face="fill-green-500 stroke-green-500" />
      <Sticker border={false} d={APPLE} edge="fill-red-700 stroke-red-700" face="fill-red-500 stroke-red-500">
        <ellipse className={'fill-red-200 ' + GLOSS} cx="7.5" cy="10.6" rx="1.1" ry="2" transform="rotate(28 7.5 10.6)" />
      </Sticker>
    </Flat>
  );
}

export function SparkleIcon() {
  return (
    <Flat box={signBox(2.33, 1.22, 21.7, 21.77)}>
      <Sticker d={SPARK} edge="fill-purple-700 stroke-purple-700" face="fill-purple-500 stroke-purple-500">
        <path className="fill-purple-300" d="M11.5 6.4c.3 1.6.9 2.7 1.9 3.5-1.2-.2-2.3 0-3.2.5.6-1.2 1-2.5 1.3-4Z" />
      </Sticker>
      <Sticker d={circlePath(19.2, 4.4, 1.5)} edge="fill-purple-500 stroke-purple-500" face="fill-purple-300 stroke-purple-300" />
    </Flat>
  );
}

export function TargetIcon() {
  return (
    <Flat box={DISC_BOX}>
      <Sticker d={DISC} edge="fill-red-700 stroke-red-700" face="fill-red-500 stroke-red-500">
        <circle cx="12" cy="11.6" r="6" className="fill-white" />
        <circle cx="12" cy="11.6" r="3" className="fill-red-500" />
      </Sticker>
    </Flat>
  );
}

export function ClockIcon() {
  return (
    <Flat box={DISC_BOX}>
      <Sticker d={DISC} edge="fill-blue-700 stroke-blue-700" face="fill-blue-500 stroke-blue-500">
        <circle cx="12" cy="11.6" r="6.3" className="fill-white" />
        <path d="M12 7.8v4l2.6 1.6" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="stroke-blue-700" />
      </Sticker>
    </Flat>
  );
}

/** Two chevrons climbing: a run of bites in a row. */
export function ComboIcon() {
  return (
    <Flat box={signBox(3.05, 2.4, 20.95, 22.9)}>
      <Sticker d={CHEVRON} transform="translate(0 4.6)" edge="fill-orange-700 stroke-orange-700" face="fill-orange-500 stroke-orange-500" />
      <Sticker d={CHEVRON} transform="translate(0 -2.8)" edge="fill-orange-700 stroke-orange-700" face="fill-orange-500 stroke-orange-500">
        <path className={'fill-orange-300 stroke-orange-300 ' + GLOSS} strokeWidth="0.6" strokeLinejoin="round" d="M6.3 12.5 10.5 8.5l.5.5-4.1 4Z" />
      </Sticker>
    </Flat>
  );
}

export function RulerIcon() {
  return (
    <Flat box={signBox(2.31, 2.31, 21.69, 22.69)}>
      <Sticker d={RULER} edge="fill-green-700 stroke-green-700" face="fill-green-500 stroke-green-500">
        <path d="m7.1 13.9 1.6 1.6M9.9 11.1l2.2 2.2M12.7 8.3l1.6 1.6M15.5 5.5l2.2 2.2" fill="none" strokeWidth="1.7" strokeLinecap="round" className="stroke-green-800" />
      </Sticker>
    </Flat>
  );
}

/** The finish flag: a straight pole and a straight-edged chequered cloth (4 × 3), big enough to read at the end of a bar. */
const POLE = 'M3.6 2.4h2.4v19.4H3.6Z';
const CLOTH = 'M6 3.2h15v11.4H6Z';
const SQUARES = Array.from({ length: 12 }, (_, i) => {
  const x = i % 4, y = Math.floor(i / 4);
  return (x + y) % 2 ? '' : `M${6 + x * 3.75} ${3.2 + y * 3.8}h3.75v3.8H${6 + x * 3.75}Z`;
}).join('');

/**
 * A finish flag: a chequered cloth with straight edges on a straight pole. Levels done, and the end of a game's levels
 * bar (with `fit`, its box cropped to the art so the pole stands square against the bar's square end).
 */
export function FinishIcon({ className = 'size-6', fit = false }: { className?: string; /** Crop the box to the art, for the end of a bar. */ fit?: boolean }) {
  return (
    <Flat className={className} box={fit ? '2.8 1.6 19.2 21.4' : signBox(2.6, 1.4, 22, 23.8)}>
      <StickerBorder d={[POLE, CLOTH]} />
      <Sticker border={false} d={POLE} edge="fill-gold-700 stroke-gold-700" face="fill-gold-600 stroke-gold-600" />
      <Sticker border={false} d={CLOTH} edge="fill-green-700 stroke-green-700" face="fill-green-100 stroke-green-100">
        <path className="fill-green-500" d={SQUARES} />
      </Sticker>
    </Flat>
  );
}

const SHIELD = 'M12 3.4 19.4 6v5.8c0 4.3-3 7.1-7.4 8.8-4.4-1.7-7.4-4.5-7.4-8.8V6Z';
/** A shield with a flame on it: what keeps the streak alight on a day without a game (the shop's lines, D-268: it was a flat drawing among these). */
export function FlameShieldIcon({ className }: { className?: string }) {
  return (
    <Flat className={className} box={signBox(3.6, 2.4, 20.4, 22.6)}>
      <Sticker d={SHIELD} edge="fill-blue-700 stroke-blue-700" face="fill-blue-500 stroke-blue-500">
        <path className="fill-white" d="M12.2 6.5c.6 2.2 3.3 3.3 3.3 6.3a3.5 3.5 0 0 1-7 0c0-1.7.9-2.5 1.5-3.5.5.5.9.9 1.1 1.4.8-1.2 1.2-2.6 1.1-4.2Z" />
      </Sticker>
    </Flat>
  );
}

/** A trophy, flat: a game's goal (the end of its levels bar) and its record. Handles, cup, stem and base, all gold. */
export function TrophyIcon({ className = 'size-6', fit = false }: { className?: string; /** Crop the box to the art (no air round it), for the end of a bar, as the chest's `fit`. */ fit?: boolean }) {
  const HANDLES = 'M7 5.4H4.4c0 2.8 1.3 4.6 3.6 5.2M17 5.4h2.6c0 2.8-1.3 4.6-3.6 5.2';
  return (
    <Flat className={className} box={fit ? '3 2.4 18 20' : signBox(3, 2.2, 21, 22.6)}>
      <path d={HANDLES} fill="none" stroke="#fff" style={{ strokeWidth: 'calc(var(--sticker-border, 0) * 1px + 2.8px)', opacity: 'min(var(--sticker-border, 0), 1)' }} strokeLinecap="round" strokeLinejoin="round" />
      <path d={HANDLES} fill="none" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" className="stroke-gold-500" />
      <StickerBorder d={[CUP, STEM, BASE]} />
      <Sticker border={false} d={STEM} edge="fill-gold-600 stroke-gold-600" face="fill-gold-600 stroke-gold-600" />
      <Sticker border={false} d={BASE} edge="fill-gold-600 stroke-gold-600" face="fill-gold-500 stroke-gold-500" />
      <Sticker border={false} d={CUP} edge="fill-gold-600 stroke-gold-600" face="fill-gold-500 stroke-gold-500">
        <path className={'fill-gold-200 ' + GLOSS} d="M8.4 4.6h1.8v4.8c0 .9.3 1.7.8 2.4-1.6-.4-2.6-1.6-2.6-3.3Z" />
      </Sticker>
    </Flat>
  );
}

