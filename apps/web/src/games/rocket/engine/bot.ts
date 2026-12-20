import { ROCKET_R, WORLD_H, fly, guideY, windAt } from './game';
import type { Body, GameState } from './types';

/** The four things two thrusters can do: none, the left, the right, both. */
const CHOICES = [[false, false], [true, false], [false, true], [true, true]] as const;
/** How far ahead it tries each choice (in steps), and how fast it likes to fly along the course (cells a second). */
const AHEAD = 11;
export const CRUISE = 2.5;
/** How fast it comes down onto the pad (cells a second): well inside a gentle landing. */
const TOUCHDOWN = 1.2;

/**
 * A pilot for the tests and the dev-tools' autopilot. Every step it tries each of the four choices for about a fifth of a
 * second on a copy of the rocket (the flight model alone, with the air's currents) and takes the one that ends
 * nearest the clear way, at about the right height, climb and pace (off the way, the climb it wants leads back to it). Over the pad it slows to a stop and comes down.
 * It knows what a player sees: where the fireflies lead.
 */
export function botFly(s: GameState): { left: boolean; right: boolean } {
  if (s.status !== 'playing') return { left: false, right: false };
  const pad = s.pad;
  let best: (typeof CHOICES)[number] = CHOICES[0];
  let least = Infinity;
  const b: Body = { x: 0, y: 0, vx: 0, vy: 0, tilt: 0, w: 0 };
  for (const c of CHOICES) {
    b.x = s.x; b.y = s.y; b.vx = s.vx; b.vy = s.vy; b.tilt = s.tilt; b.w = s.w;
    for (let i = 0; i < AHEAD; i++) {
      fly(b, c[0], c[1], windAt(s, b.x));
      if (b.y > WORLD_H - ROCKET_R) { b.y = WORLD_H - ROCKET_R; if (b.vy > 0) b.vy = 0; }
    }
    const pace = pad ? Math.max(-1.5, Math.min(CRUISE, (pad.x - b.x) * 1.2)) : CRUISE;
    let cost: number;
    if (pad && Math.abs(b.x - pad.x) < pad.half - 0.4 && b.y > pad.top - ROCKET_R - 1.2) {
      // over the pad and near it: straight down at a gentle pace, until it touches
      cost = (b.vy - TOUCHDOWN) ** 2 + (b.vx - pace) ** 2;
    } else {
      const height = guideY(s, b.x + 0.5);
      const slope = guideY(s, b.x + 1) - guideY(s, b.x);
      // the climb it wants: the way's own slope at this pace, and back towards the way when it is off it
      const climb = slope * Math.max(0.5, pace) + Math.max(-2.5, Math.min(2.5, (height - b.y) * 1.6));
      cost = 2 * (b.y - height) ** 2 + (b.vy - climb) ** 2 + (b.vx - pace) ** 2;
    }
    // a thruster alone turns the rocket (D-154): it never leans far, and never lets a turn build
    cost += 7 * Math.max(0, Math.abs(b.tilt) - 0.45) ** 2 * 10 + 0.5 * b.w * b.w + 1.5 * b.tilt * b.tilt;
    if (cost < least) { least = cost; best = c; }
  }
  return { left: best[0], right: best[1] };
}
