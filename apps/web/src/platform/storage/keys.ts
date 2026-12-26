/**
 * Everything the app keeps in localStorage, and whose it is; keys.test.ts fails when a key is written that is not here.
 * (What the server's build adds for an account of its own is listed there: this file is also the static site's.)
 */

/** A child's own: one record for each child, under the name `keyOf` gives it (who.ts). */
export const CHILD_KEYS = [
  'poiana.gamification.v1',   // stars, levels, gems, days in a row, quests, the league, the camps
  'poiana.hub.v1',            // favourite games, the list's order, what was played when
  'poiana.settings.v1',       // the look, the language, motion, hints, the voice (of these, the tablet's own go along: family.ts)
  'poiana.progress.v1',       // the older games' levels
  'poiana.avatar.v1',         // their character
  'poiana.goana.runner',      // the friend who runs in „Goana”
  'poiana.medals.v1',         // the day each step of a medal was won, and the medals worn
  'poiana.album.v1',          // the older album's mark
] as const;

/** The tablet's own, the same whoever plays. */
export const DEVICE_KEYS = [
  'poiana.who.v1',            // who plays, the children there are, and when somebody was last here (who.ts, family.ts, turn.ts)
  'poiana.account.v1',        // the grown-up's account on this device (platform/account/device.ts)
  'poiana.duo.v1',            // the two friends last chosen in „În doi” (two children play there at once)
  'poiana.offline.v1',        // which version is saved for offline
] as const;
