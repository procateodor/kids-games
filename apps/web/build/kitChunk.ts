// What every game takes from the games' kit, in one chunk that comes with the play screen (D-222). Cut automatically it was
// seven small chunks, some reached from the play screen and some only from the games, so the start panel and the pause
// menu, the same in all of them, counted as each game's own weight. scripts/first-bundle.test.ts keeps the list true.
export const EVERY_GAME = ['BoostShop', 'GameStage', 'Hud', 'Overlays', 'SoundAsk', 'focus', 'help', 'padWords', 'palette', 'pills', 'rng', 'run', 'screen', 'sound', 'useCoarsePointer'];

export const kitChunk = new RegExp(`[\\\\/]games[\\\\/]kit[\\\\/](${EVERY_GAME.join('|')})\\.tsx?$`);

/** The row of keys that picks a look is handed on by kit/panels.tsx: a game that shows none does not take it along. */
export const LOOK_PICKER = /[\\/]games[\\/]kit[\\/](LookPicker|looks)\.tsx$/;
