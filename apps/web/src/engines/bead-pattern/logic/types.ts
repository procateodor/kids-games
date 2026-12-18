export interface ModState {
  /** Per cord position: the index (in `config.tray`) of the tile the child put there, or null. */
  placed: Array<number | null>;
  /** Decoy positions whose wrong bead is still on the cord. */
  decoys: number[];
  /** On-request checking: the position the last „Leagă!” stopped at; cleared by the next change. */
  mark: number | null;
  /** The pattern's help is drawn (`helpOf`: the unit, the mirror line or the two frames): unitHint `before`, after a
   *  failed check, or after tying with `after`. */
  unit: boolean;
  status: 'playing' | 'won';
}

export type ModAction =
  | { type: 'place'; tile: number; at: number }
  /** A tap on a bead on the cord: a placed bead goes back to the tray, a decoy falls off, a given bead stays. */
  | { type: 'clear'; at: number }
  | { type: 'tie' };

export type ModEvent =
  /** `ok` is said only with live checking; with on-request checking nothing tells right from wrong before „Leagă!”. */
  | { type: 'mod/place'; tile: number; at: number; ok: boolean | null }
  /** A tile leaves the cord for the tray: sent back by the child, or (`wrong`) floating back after a live check. */
  | { type: 'mod/slide-back'; tile: number; at: number; wrong: boolean }
  /** A decoy falls off the cord. */
  | { type: 'mod/pop'; at: number }
  /** A given bead was tapped on a find-the-wrong-bead level: it belongs where it is. */
  | { type: 'mod/stays'; at: number }
  /** Live checking after a wrong bead: the visible beads before `to` pulse in their rhythm. */
  | { type: 'mod/rhythm'; to: number }
  /** A mirror cord (D-120) after a wrong bead or a failed check: the bead at `partner` mirrors the place `at`. */
  | { type: 'mod/partner'; at: number; partner: number }
  /** „Leagă!” with empty places. */
  | { type: 'mod/empty'; slots: number[] }
  /** The wave runs along the cord up to `to` (inclusive); `ok` when the whole cord is right. */
  | { type: 'mod/wave'; to: number; ok: boolean }
  /** The check stopped at `at`. */
  | { type: 'mod/miss'; at: number }
  /** The help is drawn (`help`: which kind, `length`: how many places it spans); `say` speaks its line
   *  („Asta e partea care se repetă.”, `HELP_VOICE`). */
  | { type: 'mod/unit'; from: number; length: number; say: boolean; help: 'repeat' | 'mirror' | 'layers' }
  | { type: 'mod/tied' };
