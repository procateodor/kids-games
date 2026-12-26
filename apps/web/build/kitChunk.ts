// What every game takes from the games' kit, in two chunks in place of the dozen the automatic cut made (D-225): `play-kit`,
// which the play screen itself stands on (the bar, the shop, the helps), and `kit`, which only the games reach (the start
// panel, the pause menu, the stage, the sound). They stay two on purpose: scripts/check-bundle-size.ts counts `kit` with
// every game, as it always did. scripts/first-bundle.test.ts keeps the lists true.
export const PLAY_KIT = ['BoostShop', 'Hud', 'duel', 'help', 'padWords', 'pills', 'run', 'screen', 'stage'];
export const GAME_KIT = ['GameStage', 'Overlays', 'focus', 'palette', 'rng', 'sound', 'useCoarsePointer'];

export const kitFiles = (names: readonly string[]): RegExp => new RegExp(`[\\\\/]games[\\\\/]kit[\\\\/](${names.join('|')})\\.tsx?$`);

/** The row of keys that picks a look is handed on by kit/panels.tsx: a game that shows none does not take it along. */
export const LOOK_PICKER = /[\\/]games[\\/]kit[\\/](LookPicker|looks)\.tsx$/;
