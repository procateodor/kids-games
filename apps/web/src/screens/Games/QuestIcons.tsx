import type { ReactNode } from 'react';
import { AppleIcon, BoltIcon, ClockIcon, ComboIcon, RulerIcon, SparkleIcon, StarIcon, TargetIcon } from '@poiana/ui';
import type { QuestKind } from '@/platform/gamification/quests';

export { TrophyIcon } from '@poiana/ui';

/** Each quest's icon (the art lives in the library, D-128 icons v2). */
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
