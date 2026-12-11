import { z } from 'zod';

/**
 * Child profiles (doc 13 Phase 16, doc 10 §7.4): a family's child is a class of one with exactly three fields — a
 * nickname, an avatar from the sticker art and an age band — and nothing else: no name, birthday, photo or school.
 * Doc 17 §6 and doc 21 §2 (the nickname policy) were not available: the rules here are placeholders (D-079).
 */
export const NICKNAME_MAX = 20;
export const CHILDREN_MAX = 6;
export const AGE_BANDS = ['3-4', '5-6', '7-8', '9-10'] as const;
/** Avatars are stickers the app already draws (never an upload or a URL). */
export const AVATARS = [
  'apple/sun', 'bear-paw/violet', 'burrow/mint', 'bush/sun', 'butterfly/violet', 'carrot/sun',
  'number-block/mint', 'rock/violet', 'sack/sun', 'scale/mint',
] as const;

/**
 * A nickname, not a full name: letters with spaces, hyphens or apostrophes between them; no digits, `@`, dots or
 * slashes, so an address, a telephone number or a link cannot be typed. The screen asks for a nickname.
 */
export const nickname = z.string().trim().min(1).max(NICKNAME_MAX).regex(/^\p{L}+(?:[ '’-]\p{L}+)*$/u);

export const childCreate = z.strictObject({ nickname, avatar: z.enum(AVATARS), ageBand: z.enum(AGE_BANDS) });
export type ChildCreate = z.infer<typeof childCreate>;
export const childPatch = z.strictObject({ nickname: nickname.optional(), avatar: z.enum(AVATARS).optional(), ageBand: z.enum(AGE_BANDS).optional() })
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: 'empty' });

export const childSummary = z.strictObject({
  id: z.string(),
  nickname: z.string(),
  avatar: z.enum(AVATARS),
  ageBand: z.enum(AGE_BANDS),
  levelsCompleted: z.number().int().nonnegative(),
  lastActivityAt: z.iso.datetime().nullable(),
});
export type ChildSummary = z.infer<typeof childSummary>;
export const childrenResponse = z.strictObject({ children: z.array(childSummary), capabilities: z.strictObject({ profiles: z.boolean() }) });
export type ChildrenResponse = z.infer<typeof childrenResponse>;
