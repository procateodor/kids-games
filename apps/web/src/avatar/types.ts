import type { Locale } from '@poiana/shared';

/**
 * The child's own character: what was chosen in each drawer of the wardrobe, as ids only. Nothing is typed and nothing
 * is about a person; it is kept on this device (`store.ts`). Every kind stands on the cast's one rig
 * (packages/ui/src/characters), so any hat, coat or pair of glasses fits any of them, and it moves as the friends do.
 */
export const DRAWERS = ['kind', 'marks', 'eyes', 'mouth', 'hair', 'hat', 'glasses', 'clothes', 'back', 'hand', 'pal', 'scene'] as const;
export type DrawerId = (typeof DRAWERS)[number];

/** The parts of a look that also have a colour of their own. */
export const TINTS = ['body', 'hair', 'hat', 'clothes', 'back'] as const;
export type TintId = (typeof TINTS)[number];

/** How the character stands on its card (poses of the rig, packages/ui). */
export const STANCES = ['idle', 'wave', 'cheer', 'celebrate', 'think', 'point', 'sleep'] as const;
export type Stance = (typeof STANCES)[number];

export interface Look {
  /** The piece worn from each drawer; `none` where the drawer may be empty (every one but `kind`, `eyes`, `mouth` and `scene`). */
  pieces: Record<DrawerId, string>;
  /** Ids of colours, each from the palette its part offers (`Wardrobe.colours`). */
  tints: Record<TintId, string>;
  stance: Stance;
}

/**
 * What a piece asks before it can be worn. Read from the child's record, never counted anew, always the same for
 * everyone and said beside the piece: no luck, no time limit, nothing for real money.
 */
export type Need =
  /** Stars won in one game (a piece on that game's theme). */
  | { game: string; stars: number }
  /** Stars won in all the games together. */
  | { stars: number }
  /** Full pages of the album of stickers (D-255). */
  | { pages: number }
  /** Gems, which are only ever won by playing: a fixed price, always shown. Pretty extras only, never a game's own piece nor what a child needs to look like themselves. */
  | { gems: number };

/** From this many gems on, a piece is a long wish (D-289): weeks of saving, at the end of its drawer, shown with how much of it is there. */
export const WISH_GEMS = 500;
export const isWish = ({ need }: Pick<Piece, 'need'>): boolean => !!need && 'gems' in need && need.gems >= WISH_GEMS;

export interface Piece {
  id: string;
  name: Record<Locale, string>;
  /** Free from the first minute when it is left out. */
  need?: Need;
  /** Takes the drawer's colour (`TintId` of the same name). */
  tinted?: true;
}

export interface Colour { id: string; name: Record<Locale, string>; /** The colour of its key on the page. */ swatch: string }

/** A look ready made, put on in one press: only pieces that are free from the first minute. */
export interface Outfit { id: string; name: Record<Locale, string>; pieces: Partial<Record<DrawerId, string>>; tints?: Partial<Record<TintId, string>> }

/** Everything the page needs to know about the wardrobe (`catalog/index.ts`, loaded when it is opened). */
export interface Wardrobe {
  drawers: Record<DrawerId, readonly Piece[]>;
  /** The colours a part may have; the body's own depend on the kind (skins for a child, furs for a fox). */
  colours(tint: TintId, look: Look): readonly Colour[];
  outfits: readonly Outfit[];
  /** The look of a child who has chosen nothing yet. */
  first: Look;
}

/*
 * What the art gives the page (Avatar.tsx, icons.tsx), all decorative unless they get a `label`:
 *   <Avatar look size pose? expression? motion? react? label? />   the whole figure on the rig, without its scene
 *   <AvatarFace look size? />                                      the face on a disc: a row of the league, a tab's sign
 *   <Scene look />                                                 the scene behind, filling its box (any shape of box)
 *   <PieceArt drawer id look />                                    one piece alone on a 64 x 64 box, for its key
 *   <DrawerIcon id />                                              the sign of a drawer
 */
