import { useLayoutEffect, useState, type RefObject } from 'react';

/*
 * On-screen keys laid over the board (D-195; `GameStage` with `controlsAt="over"`, `TouchPad` with `over`). Keys that
 * stand outside the board cost it a row of its height on an upright screen and a column at each side on one held
 * sideways (D-169). Laid over the picture, see-through, in the two lower corners, they cost it nothing, as long as
 * nothing that is played lies under them. Whether that holds is the game's to say, for its board at this size: here
 * is only the arithmetic both sides share.
 *
 * The contract. The kit says what room the keys take in the stage's two lower corners (`zones`) and what box the old
 * placement would have left the board (`split`). The game lays its play out both ways with its renderer's own
 * arithmetic and declares the corners safe only where the play, clear of both zones, is truly larger than in the old
 * box (`gains`). Where it is, the game sets `controlsAt="over"` and hands the same zones to its renderer, which keeps
 * everything that can be played out of them: the corners hold scenery alone. Where it is not, the game keeps `split`
 * and nothing changes.
 */

/** A corner the keys take, measured from the board's lower corner: its width in from the side and its height up from the bottom. */
export interface Zone { w: number; h: number }
/** The two lower corners of the board that the keys laid over it take, in CSS pixels. */
export interface KeyZones { left: Zone; right: Zone }

/** What a game needs to choose between the keys beside its board and the keys over it. */
export interface KeyRoom {
  /** The stage under the bar: the board's box when the keys lie over it. */
  w: number;
  h: number;
  /** The board's box when the keys stand outside it (`controlsAt="split"`): what the game has today. */
  split: { w: number; h: number };
  /** The corners the keys take when they lie over the board. */
  zones: KeyZones;
}

/** The screen's own insets (a notch, the home bar), in CSS pixels. */
export interface Insets { left: number; right: number; bottom: number }

/** A key's side (kit/TouchPad `PAD_KEY`): 64 px, 72 from a tablet's width up. */
export const KEY_SIDE = { phone: 64, tablet: 72 } as const;
/** From the screen's edge to a key at the least; between two keys of a column; a key's lip under its face. */
const EDGE = 8;
const BETWEEN = 8;
const LIP = 4;
/** How far past a key's face its zone reaches: the key's own hit area (`PAD_KEY` takes a press 4 px past its face). */
const REACH = 4;

/**
 * The room of a stage of `w` × `h` (pure, so a game's test can ask it): `keys` is how many keys stand under the left
 * thumb and under the right one, `side` a key's side, `sideways` whether the screen is held on its side.
 */
export function keyRoom(w: number, h: number, o: { keys: readonly [number, number]; side: number; sideways: boolean; insets?: Insets }): KeyRoom {
  const { side } = o;
  const left = Math.max(EDGE, o.insets?.left ?? 0);
  const right = Math.max(EDGE, o.insets?.right ?? 0);
  const bottom = Math.max(EDGE, o.insets?.bottom ?? 0);
  // over the board the keys of a thumb stand in a column in the corner, whichever way the screen is held
  const column = (n: number) => bottom + n * (side + LIP) + (n - 1) * BETWEEN + REACH;
  const zones: KeyZones = {
    left: { w: left + side + REACH, h: column(o.keys[0]) },
    right: { w: right + side + REACH, h: column(o.keys[1]) },
  };
  // outside the board (`GameStage`'s split placement): one row under it, or a column at each side
  const split = o.sideways
    ? { w: Math.max(1, w - (side + EDGE + left) - (side + EDGE + right)), h }
    : { w, h: Math.max(1, h - (EDGE + side + LIP + bottom)) };
  return { w, h, split, zones };
}

/**
 * Whether a board laid out clear of the keys' zones is worth it over the one in the old box: `size` is the side of
 * what is played (a cell, a lane) and `area` how much of it the screen shows, each as [over, split]. Things may be at
 * most 3% smaller, and the play must cover at least 5% more of the screen; otherwise the old placement stays.
 */
export function gains(size: readonly [number, number], area: readonly [number, number]): boolean {
  return size[0] >= size[1] * 0.97 && area[0] >= area[1] * 1.05;
}

/** Whether the box `x`, `y`, `w`, `h` (in a board of `boardW` × `boardH`, from its top left corner) is clear of both zones. */
export function clearOfKeys(zones: KeyZones, boardW: number, boardH: number, x: number, y: number, w: number, h: number): boolean {
  // (to a thousandth of a pixel: a layout that ends exactly at a zone is clear of it)
  const e = 0.001;
  const hitsLeft = x < zones.left.w - e && y + h > boardH - zones.left.h + e;
  const hitsRight = x + w > boardW - zones.right.w + e && y + h > boardH - zones.right.h + e;
  return !hitsLeft && !hitsRight;
}

/** The room of `stage` (the box under the bar that holds the board and its keys) as it is now, for `left` and `right` keys under the two thumbs. */
export function readKeyRoom(stage: HTMLElement, left: number, right: number): KeyRoom {
  // the screen's insets cannot be read from a script: an unseen box takes them as its padding
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;pointer-events:none;padding:0 env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  stage.appendChild(probe);
  const cs = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  const insets = { left: px(cs.paddingLeft), right: px(cs.paddingRight), bottom: px(cs.paddingBottom) };
  probe.remove();
  const media = (q: string) => typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
  return keyRoom(stage.clientWidth, stage.clientHeight, {
    keys: [left, right],
    // (the same breakpoint and the same orientation query the keys' own styles use)
    side: media('(min-width: 48rem)') ? KEY_SIDE.tablet : KEY_SIDE.phone,
    sideways: media('(orientation: landscape)'),
    insets,
  });
}

const sameRoom = (a: KeyRoom, b: KeyRoom) => a.w === b.w && a.h === b.h && a.split.w === b.split.w && a.split.h === b.split.h
  && a.zones.left.w === b.zones.left.w && a.zones.left.h === b.zones.left.h && a.zones.right.w === b.zones.right.w && a.zones.right.h === b.zones.right.h;

/**
 * The room of the stage that holds the board `wrap` (the stage under the bar, whichever placement the keys have now),
 * kept up to date as the screen turns or changes size; null while `on` is false (a mouse and a keyboard: no keys), and
 * before the first measure. `left`, `right`: how many keys stand under the left thumb and under the right one.
 */
export function useKeyRoom(wrap: RefObject<HTMLElement | null>, left: number, right: number, on: boolean): KeyRoom | null {
  const [room, setRoom] = useState<KeyRoom | null>(null);
  useLayoutEffect(() => {
    const stage = wrap.current?.parentElement;
    if (!on || !stage) { setRoom(null); return; }
    const read = () => {
      const next = readKeyRoom(stage, left, right);
      setRoom((r) => (r && sameRoom(r, next) ? r : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(stage);
    window.addEventListener('resize', read);
    return () => { ro.disconnect(); window.removeEventListener('resize', read); };
  }, [wrap, left, right, on]);
  return room;
}
