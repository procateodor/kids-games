import type { ReactNode } from 'react';
import { BoltIcon, StarIcon } from '@poiana/ui';
import type { QuestKind } from '@/platform/gamification/quests';

/**
 * The quests' icons (original art, D-128), in the stat icons' flat recipe: the shape in a darker shade nudged down for
 * its edge, the shape in its colour, and one light shape for its gloss. 24 × 24, decoration only.
 */
const EDGE = 'translate(0 1.3)';

/** The white border round a sticker (as the stat icons have), so it reads on a dark page too. */
function Border({ d, extra }: { d: string; extra?: string }) {
  return (
    <g fill="#fff" stroke="#fff" strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round">
      <path d={d} transform={extra} />
      <path d={d} transform={`${extra ?? ''} ${EDGE}`} />
    </g>
  );
}

function Flat({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0 overflow-visible">{children}</svg>;
}

const APPLE = 'M12 7.2c-1.6-1.2-3.4-1.5-5-.9C4.3 7.4 3.3 10.6 4 14c.8 3.9 3.6 7.2 6.1 7.2.8 0 1.2-.4 1.9-.4s1.1.4 1.9.4c2.5 0 5.3-3.3 6.1-7.2.7-3.4-.3-6.6-3-7.7-1.6-.6-3.4-.3-5 .9Z';
const SPARK = 'M12 2.5c.6 4.4 2.7 7.1 7.4 8.2.5.1.5.8 0 .9-4.7 1.1-6.8 3.8-7.4 8.2-.1.5-.8.5-.9 0-.6-4.4-2.7-7.1-7.4-8.2-.5-.1-.5-.8 0-.9 4.7-1.1 6.8-3.8 7.4-8.2.1-.5.8-.5.9 0Z';
const RULER = 'M3.6 15.2 15.2 3.6a1.6 1.6 0 0 1 2.3 0l2.9 2.9a1.6 1.6 0 0 1 0 2.3L8.8 20.4a1.6 1.6 0 0 1-2.3 0l-2.9-2.9a1.6 1.6 0 0 1 0-2.3Z';

function AppleIcon() {
  return (
    <Flat>
      <Border d={APPLE} />
      <path className="fill-red-700" d={APPLE} transform={EDGE} />
      <path className="fill-red-500" d={APPLE} />
      <path className="fill-green-600" d="M12.4 6.6c.2-2.4 1.6-4 4-4.2-.1 2.4-1.6 4-4 4.2Z" />
      <path className="fill-white/45" d="M6.6 9.4c.6-1 1.6-1.4 2.5-1.3-.9.8-1.5 1.8-1.8 3.1-.5-.4-.9-1.1-.7-1.8Z" />
    </Flat>
  );
}

function SparkleIcon() {
  return (
    <Flat>
      <Border d={SPARK} />
      <path className="fill-purple-700" d={SPARK} transform={EDGE} />
      <path className="fill-purple-500" d={SPARK} />
      <path className="fill-white/45" d="M11.5 6.2c.3 1.6.9 2.8 1.9 3.6-1.2-.2-2.3 0-3.2.5.6-1.2 1-2.6 1.3-4.1Z" />
      <circle cx="19" cy="4.6" r="1.7" className="fill-purple-300" />
      <circle cx="5" cy="19.2" r="1.3" className="fill-purple-300" />
    </Flat>
  );
}

function TargetIcon() {
  return (
    <Flat>
      <circle cx="12" cy="12.65" r="11.1" fill="#fff" />
      <circle cx="12" cy="13.3" r="9.4" className="fill-red-700" />
      <circle cx="12" cy="12" r="9.4" className="fill-red-500" />
      <circle cx="12" cy="12" r="6.4" className="fill-white" />
      <circle cx="12" cy="12" r="3.4" className="fill-red-500" />
      <path className="fill-white/40" d="M5.3 9.2a7.6 7.6 0 0 1 4-4.2c-1.3 1.4-2.3 3-2.7 4.9-.5 0-1-.2-1.3-.7Z" />
    </Flat>
  );
}

function ClockIcon() {
  return (
    <Flat>
      <circle cx="12" cy="12.65" r="11.1" fill="#fff" />
      <circle cx="12" cy="13.3" r="9.4" className="fill-blue-700" />
      <circle cx="12" cy="12" r="9.4" className="fill-blue-500" />
      <circle cx="12" cy="12" r="6.6" className="fill-white" />
      <path d="M12 8v4.2l2.6 1.6" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-blue-700" />
      <path className="fill-white/40" d="M5.2 9.2a7.6 7.6 0 0 1 4-4.2c-1.3 1.4-2.3 3-2.7 4.9-.5 0-1-.2-1.3-.7Z" />
    </Flat>
  );
}

function ComboIcon() {
  // two chevrons climbing: a run of bites in a row
  const UP = 'M4.5 13.2 12 6l7.5 7.2a1.8 1.8 0 0 1-2.5 2.6L12 11l-5 4.8a1.8 1.8 0 0 1-2.5-2.6Z';
  return (
    <Flat>
      <Border d={UP} extra="translate(0 5)" />
      <Border d={UP} extra="translate(0 -2.5)" />
      <g transform="translate(0 5)">
        <path className="fill-orange-700" d={UP} transform={EDGE} />
        <path className="fill-orange-500" d={UP} />
      </g>
      <g transform="translate(0 -2.5)">
        <path className="fill-orange-700" d={UP} transform={EDGE} />
        <path className="fill-orange-500" d={UP} />
        <path className="fill-white/45" d="M6 12.4 10.6 8l.6.6-4.4 4.3Z" />
      </g>
    </Flat>
  );
}

function RulerIcon() {
  return (
    <Flat>
      <Border d={RULER} />
      <path className="fill-green-700" d={RULER} transform={EDGE} />
      <path className="fill-green-500" d={RULER} />
      <path d="m7 14 1.6 1.6M9.8 11.2l2.2 2.2M12.6 8.4l1.6 1.6M15.4 5.6l2.2 2.2" fill="none" strokeWidth="1.6" strokeLinecap="round" className="stroke-green-800" />
    </Flat>
  );
}

/** A trophy, flat: a game's goal (the end of its levels bar) and its record. */
export function TrophyIcon({ className = 'size-6' }: { className?: string }) {
  const CUP = 'M7 3.5h10v6.2a5 5 0 0 1-10 0Z';
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 overflow-visible ${className}`}>
      <Border d={CUP} />
      <path d="M7 17.6h10v3H7z" fill="#fff" stroke="#fff" strokeWidth={3.4} strokeLinejoin="round" />
      <path d="M7 5.5H4.6a.6.6 0 0 0-.6.6c0 2.6 1.4 4.4 3.6 4.9M17 5.5h2.4c.3 0 .6.3.6.6 0 2.6-1.4 4.4-3.6 4.9" fill="none" strokeWidth="1.8" strokeLinecap="round" className="stroke-gold-600" />
      <path className="fill-gold-700" d={CUP} transform={EDGE} />
      <path className="fill-gold-500" d={CUP} />
      <rect x="10.8" y="14" width="2.4" height="3.6" className="fill-gold-600" />
      <rect x="7.6" y="17.6" width="8.8" height="3" rx="1.2" className="fill-gold-700" />
      <path className="fill-white/45" d="M8.6 4.8h1.8v4.6c0 .9.3 1.7.8 2.4-1.6-.4-2.6-1.6-2.6-3.3Z" />
    </svg>
  );
}

/** Each quest's icon. */
export const QUEST_ICON: Record<QuestKind, ReactNode> = {
  xp: <BoltIcon />,
  perfectLevels: <StarIcon />,
  wins: <TargetIcon />,
  food: <AppleIcon />,
  powerUps: <SparkleIcon />,
  playMs: <ClockIcon />,
  combo: <ComboIcon />,
  length: <RulerIcon />,
};
