// The cast (D-125): characters drawn in code as SVG on a shared rig, animated with Motion.
export { Character, characterInfo, Rigged, type CharacterProps } from './Character';
// what a character of one's own is drawn with (`spec` of Character: apps/web/src/avatar)
export { Pupils } from './face';
export { holdCast } from './hold';
export {
  SpeechBubble,
  CharacterWithBubble,
  TypingDots,
  speechBubbleVariants,
  type SpeechBubbleProps,
  type CharacterWithBubbleProps,
  type BubbleTail,
} from './SpeechBubble';
export { CHARACTER_IDS, POSES, EXPRESSIONS, type CharacterId, type CharacterSpec, type Drawing, type Pose, type Expression, type Pt } from './types';
export { POSE_DEFS, type Mouth, type PartPose } from './poses';
