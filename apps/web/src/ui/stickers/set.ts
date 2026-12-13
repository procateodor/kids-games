/**
 * One game's sticker motifs (doc 03 §10): `sets/<prefix>.ts` per game (`prefix` is the game's level-id prefix, `nav`
 * for nav-01…), default-exporting its motif names. A sticker id is `<motif>/<background>`; a motif name belongs to
 * one game only. The drawings are in `<prefix>/art.ts` (the two first games share `art.ts`), exporting
 * `ART: Record<motif, Component>` (SVG content for a 0…100 box, ui/stickers/Face.tsx). The index finds both kinds of
 * file; the drawings load in chunks of their own, so a new game's stickers never grow the initial JavaScript. The
 * content validator reads the set files to accept a level's `success.sticker` only from its own game's motifs.
 */
export type StickerSet = readonly string[];

/** The three backgrounds, the second part of a sticker id. */
export const STICKER_BACKGROUNDS = ['sun', 'violet', 'mint'] as const;
