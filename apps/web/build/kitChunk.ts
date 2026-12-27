// What every game takes from the games' kit, in two chunks in place of the dozen the automatic cut made (D-225): `play-kit`,
// which the play screen itself stands on (the bar, the shop, the helps), and `kit`, which only the games reach (the start
// panel, the pause menu, the stage, the sound). They stay two on purpose: scripts/check-bundle-size.ts counts `kit` with
// every game, as it always did. scripts/first-bundle.test.ts keeps the lists true.
export const PLAY_KIT = ['BoostShop', 'Hud', 'duel', 'help', 'padWords', 'pills', 'run', 'screen', 'stage', 'whole'];
export const GAME_KIT = ['GameStage', 'Overlays', 'focus', 'palette', 'rng', 'sound', 'useCoarsePointer'];

export const kitFiles = (names: readonly string[]): RegExp => new RegExp(`[\\\\/]games[\\\\/]kit[\\\\/](${names.join('|')})\\.tsx?$`);

/** The icons of those panels that nothing on the first page shows: a file each, they were three wrappers round three small drawings, and three requests. */
export const PANEL_ICONS = /[\\/]lucide-react[\\/].*[\\/]icons[\\/](house|rotate-ccw|zap)\.m?js$/;

/** The timed powers and the two of their signs that every game with powers loads for them: three files of a few hundred bytes, half of it wrapping. */
export const POWERS = /[\\/]games[\\/]kit[\\/]powers\.tsx?$|[\\/]lucide-react[\\/].*[\\/]icons[\\/](shield|snail)\.m?js$/;

/** What plays a sound and what puts the sound to sleep: whoever loads the one needs the other. */
export const PLAYER = /[\\/]platform[\\/]audio[\\/](player|session)\.ts$/;

/** The row of keys that picks a look is handed on by kit/panels.tsx: a game that shows none does not take it along. */
export const LOOK_PICKER = /[\\/]games[\\/]kit[\\/](LookPicker|looks)\.tsx$/;

/**
 * The world of a game whose size is near its budget (its engine and its drawings), one file: it is reached by the game, by its camp,
 * by its simulated player and by the friend who helps (D-274), and the automatic cut made five small ones of it, which weigh two kB
 * more. Not in it: what the game asks for later.
 */
const WORLD = /[\\/]games[\\/](guardians|splash)[\\/](?:engine[\\/](?!bot|sim|shop|skillLines)|render[\\/](?!parts|bossArt|backdropFar|places|garden|skillArt))[\w-]+\.ts$/;
export const worldOf = (id: string): string | null => { const m = WORLD.exec(id); return m ? `${m[1]}-world` : null; };
