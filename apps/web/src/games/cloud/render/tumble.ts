import { TAU, clamp, clamp01, easeInOut } from '../../kit/canvas';

/**
 * Nori after a knock (the play has ended: this is the picture only). He used to hang in the sky where he was stopped;
 * now he is flattened for a blink on what he met, goes over backwards and down onto the grass, squashes, bounces once and
 * sits; and his beanie, thrown off by the knock, comes down on his head after him. From any height it is over before the
 * panel comes (`RESULT_DELAY_MS.lost`).
 */
export interface Tumble {
  /** Cells back along the sky from where he was stopped, and down from there. */
  back: number;
  down: number;
  /** Over 0 pressed thin and tall, under 0 wide and low. */
  flat: number;
  turn: number;
  /** His beanie off his head: how high over its place there (cells; 0 on his head), and its turn. */
  hat: number;
  hatTurn: number;
  /** He has come down on the grass. */
  landed: boolean;
}

/** Seconds: how long he is pressed on what he met, and how long after him his beanie lands. */
const HELD = 0.09;
const HAT_LATE = 0.16;
/** Cells a second: thrown a little up and back; and how far back at most (cells). */
const UP = 3;
const BACK = 1.15;
const BACK_MAX = 0.6;
/** How high over the place of the knock his beanie flies (cells), and how it sits on him afterwards: a little askew. */
const HAT_UP = 0.95;
export const ASKEW = 0.24;

/** How fast he falls from `h` cells over the grass (cells a second, a second): the higher, the faster, so that he is down in time. */
const pull = (h: number) => clamp((h + 1.86) * 5.2, 22, 40);
/** When he lands and when his beanie does, in seconds after the knock. */
export function landings(h: number): readonly [number, number] {
  const g = pull(h);
  const he = HELD + (UP + Math.sqrt(UP * UP + 2 * g * h)) / g;
  return [he, he + HAT_LATE];
}

/** `t` seconds after the knock, `h` cells over where he sits on the grass. */
export function tumble(t: number, h: number, out: Tumble): Tumble {
  const g = pull(h);
  const [land, hatLand] = landings(h);
  const air = t - HELD;
  out.landed = t >= land;
  if (air < 0) {
    out.back = out.down = out.turn = out.hat = out.hatTurn = 0;
    out.flat = Math.sin(clamp01(t / HELD) * Math.PI * 0.5);
    return out;
  }
  const flight = land - HELD;
  out.back = Math.min(BACK_MAX, BACK * Math.min(air, flight));
  // a long way down he goes right over; a short way he only tips back
  out.turn = air >= flight ? 0 : flight > 0.45 ? -TAU * easeInOut(air / flight) : -0.5 * Math.sin((air / flight) * Math.PI);
  if (air < flight) {
    out.down = (g * air * air) / 2 - UP * air;
    out.flat = Math.exp(-air / 0.05);
  } else {
    // one small bounce, as high as the fall was long
    const since = air - flight;
    const high = clamp(0.06 + h * 0.03, 0, 0.24);
    const v = Math.sqrt(2 * g * high);
    out.down = h - Math.max(0, v * since - (g * since * since) / 2);
    out.flat = -Math.cos(since * 26) * Math.exp(-since / 0.11) * clamp(0.5 + h * 0.12, 0, 1);
  }
  // his beanie, on its own way up and down again; it meets his head at `hatLand`
  const own = hatLand - HELD;
  if (air < own) {
    const u = (Math.sqrt(2 * HAT_UP) + Math.sqrt(2 * HAT_UP + 2 * h)) / own;
    const at = (u * u * air * air) / 2 - Math.sqrt(2 * HAT_UP) * u * air;
    out.hat = Math.max(0, out.down - at);
    out.hatTurn = (TAU + ASKEW) * easeInOut(air / own);
  } else {
    out.hat = 0;
    out.hatTurn = ASKEW;
    const since = air - own;
    out.flat -= 0.35 * Math.exp(-since / 0.07) * Math.cos(since * 30);
  }
  return out;
}
