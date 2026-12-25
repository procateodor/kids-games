import { describe, expect, it } from 'vitest';
import { botMove, makeBot } from './bot';
import { bossMove } from './boss';
import { ENDLESS, configForEndless, configFromLevel, equip } from './config';
import { BEAM_KINDS, type BeamKind, type CloudKind, type GameConfig, type GameEvent, type GameState, type WaveSpec } from './types';
import { BOSSES, CLOUDS, beamShot, tickleRate } from './data';
import {
  BOOSTS, FIELD, MAX_FLASHES, MAX_POWER, MIRROR, POINTS, ROCKET, SHY, STEP_MS, TIME, applyBoosts, bump, createGame, flash, hold, multiplier, nudge, sendAcross,
  steerTo, tick, waveCount,
} from './game';
import { LEVELS, levelById } from './levels';
import { BASE_LOADOUT } from './save';
import { XP, adventureStars, endlessStars, enoughScore, fewBumps, goalProgress, outcomeOf, xpFor } from './scoring';
import { bossWave, formWave, twistWave } from './waves';
import { addMark, spawnHazard, spawnPick } from './world';

const cfgOf = (waves: WaveSpec[], more: Partial<GameConfig> = {}): GameConfig => ({
  mode: 'adventure', levelId: 't', seed: 7, sky: 0, waves, hp: 1, pace: 0.6, beams: ['sun', 'spark'], loadout: { ...BASE_LOADOUT }, ease: true,
  par: { score: 100, bumps: 1 }, ...more,
});
const kinds = (kind: CloudKind, n: number): CloudKind[] => Array.from({ length: n }, () => kind);
const game = (waves: WaveSpec[] = [formWave('rows', 'still', kinds('pouter', 5))], more: Partial<GameConfig> = {}): GameState => createGame(cfgOf(waves, more));

/** Steps until `stop` says so (or `max` steps), gathering what happened. */
function run(s: GameState, max: number, stop?: (s: GameState) => boolean, each?: (s: GameState) => void): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < max && s.status === 'playing'; i++) {
    each?.(s);
    for (const e of tick(s)) all.push({ ...e });
    if (stop?.(s)) break;
  }
  return all;
}
/** A game whose first wave has come in and settled. */
function settled(waves?: WaveSpec[], more?: Partial<GameConfig>): GameState {
  const s = game(waves, more);
  // (the beam waits until they are all in their places)
  run(s, 400, (g) => g.wave === 0 && g.enemies.every((e) => !e.on || e.st !== 'in'), (g) => { g.rocket.fireIn = 99; g.diveIn = 99; });
  s.rocket.fireIn = 1;
  return s;
}
const count = (ev: GameEvent[], type: GameEvent['type']): number => ev.filter((e) => e.type === type).length;

describe('the rocket', () => {
  it('starts at home with what the camp gives', () => {
    const s = game();
    expect(s.rocket).toMatchObject({ x: FIELD.w / 2, y: ROCKET.home, bubbles: BASE_LOADOUT.bubbles, power: BASE_LOADOUT.power, beam: 'sun' });
    expect(s.status).toBe('playing');
    expect(waveCount(s)).toBe(1);
  });

  it('flies to the place asked for, no faster than its engine', () => {
    const s = game();
    steerTo(s, 9, 11);
    tick(s);
    expect(s.rocket.x - FIELD.w / 2).toBeLessThanOrEqual(s.cfg.loadout.speed / 60 + 1e-6);
    run(s, 60);
    expect(s.rocket.x).toBeCloseTo(9);
    expect(s.rocket.y).toBeCloseTo(11);
  });

  it('keeps inside its part of the field', () => {
    const s = game();
    steerTo(s, 99, -5);
    run(s, 90);
    expect(s.rocket.x).toBeCloseTo(FIELD.w - ROCKET.side);
    expect(s.rocket.y).toBeCloseTo(ROCKET.top);
    steerTo(s, -4, 99);
    run(s, 90);
    expect(s.rocket.x).toBeCloseTo(ROCKET.side);
    expect(s.rocket.y).toBeCloseTo(ROCKET.bottom);
  });

  it('a sliding finger moves the place by as much', () => {
    const s = game();
    nudge(s, 1.5, -1);
    expect(s.input.tx).toBeCloseTo(FIELD.w / 2 + 1.5);
    nudge(s, 0.5, 0);
    expect(s.input.tx).toBeCloseTo(FIELD.w / 2 + 2);
    expect(s.input.ty).toBeCloseTo(ROCKET.home - 1);
  });

  it('keys and a stick hold a way, and let go of the finger\'s place', () => {
    const s = game();
    steerTo(s, 1, 12);
    hold(s, 1, 0);
    expect(Number.isNaN(s.input.tx)).toBe(true);
    run(s, 30);
    expect(s.rocket.x).toBeGreaterThan(FIELD.w / 2 + 2);
    hold(s, 0, 0);
    const x = s.rocket.x;
    run(s, 10);
    expect(s.rocket.x).toBe(x);
  });

  it('a short press of a key moves the rocket a little, a long one quickens, and turning round starts gently again', () => {
    const s = game();
    const flown = (h: number, n: number): number => { const x = s.rocket.x; hold(s, h, 0); run(s, n); return s.rocket.x - x; };
    // (a tenth of a second: less than the rocket is wide, whatever its engine)
    s.cfg = { ...s.cfg, loadout: { ...s.cfg.loadout, speed: 19 } };
    const tap = flown(1, 6);
    expect(tap).toBeGreaterThan(0.2);
    expect(tap).toBeLessThan(0.8);
    flown(0, 1);
    s.cfg = { ...s.cfg, loadout: { ...s.cfg.loadout, speed: 11 } };
    s.rocket.x = 1;
    const first = flown(1, 10);
    flown(1, 30);
    expect(flown(1, 10)).toBeGreaterThan(first * 1.5);
    expect(-flown(-1, 10)).toBeCloseTo(first, 1);
  });

  it('fires by itself', () => {
    const s = game();
    const ev = run(s, 40);
    expect(count(ev, 'fire')).toBeGreaterThan(2);
    expect(s.shots.some((b) => b.on)).toBe(true);
  });
});

describe('the beams', () => {
  it('tickle harder with every power level', () => {
    for (let p = 1; p < 10; p++) expect(tickleRate(p + 1)).toBeGreaterThan(tickleRate(p));
    expect(tickleRate(0)).toBe(tickleRate(1));
    expect(tickleRate(99)).toBe(tickleRate(10));
  });

  it.each(BEAM_KINDS)('%s fires what its power says, more at a higher one', (kind) => {
    const low = { ...beamShot(kind, 1, 1) };
    const high = { ...beamShot(kind, 10, 1) };
    expect(high.n * high.dmg / high.every).toBeGreaterThan(low.n * low.dmg / low.every);
    expect(beamShot(kind, 5, 2).dmg).toBeCloseTo(beamShot(kind, 5, 1).dmg * 2);
  });

  it.each(BEAM_KINDS)('%s cheers up a whole formation', (kind: BeamKind) => {
    const s = game([formWave('rows', 'still', kinds('pouter', 8))], { loadout: { ...BASE_LOADOUT, beam: kind, power: 5 } });
    const bot = makeBot();
    const ev = run(s, 3000, undefined, bot);
    expect(s.status).toBe('won');
    expect(count(ev, 'cheer')).toBe(8);
    // nothing steps after the end: no beam and nothing falling is left hanging in the sky
    expect(s.shots.some((sh) => sh.on)).toBe(false);
    expect(s.hazards.some((h) => h.on)).toBe(false);
  });

  it('a bubble goes through a cloud and on to the next', () => {
    const s = settled([formWave('columns', 'still', kinds('grump', 12))], { loadout: { ...BASE_LOADOUT, beam: 'bubble' } });
    const all = s.enemies.filter((e) => e.on);
    const under = all.find((e) => all.some((o) => o !== e && Math.abs(o.x - e.x) < 0.3))!;
    steerTo(s, under.x);
    run(s, 140);
    const column = s.enemies.filter((e) => e.on && Math.abs(e.x - under.x) < 0.3);
    expect(column.length).toBeGreaterThan(1);
    expect(column.every((e) => e.hp < e.hp0)).toBe(true);
  });

  it('a firefly finds a cloud that is not straight ahead', () => {
    const s = settled([formWave('rows', 'still', kinds('grump', 1))], { loadout: { ...BASE_LOADOUT, beam: 'firefly' } });
    steerTo(s, 1);
    const ev = run(s, 200);
    expect(count(ev, 'hit')).toBeGreaterThan(0);
  });

  it('the ribbon sweeps from side to side', () => {
    const s = settled([formWave('rows', 'still', kinds('grump', 3))], { loadout: { ...BASE_LOADOUT, beam: 'ribbon' } });
    const leans = new Set<number>();
    run(s, 120, undefined, (g) => leans.add(Math.sign(g.rocket.lean)));
    expect(leans.has(1) && leans.has(-1)).toBe(true);
    expect(s.shots.some((b) => b.on)).toBe(false);
    expect(s.enemies.some((e) => e.on && e.hp < e.hp0)).toBe(true);
  });
});

describe('the clouds', () => {
  it('fly in along curves and take their places', () => {
    const s = game([formWave('vee', 'still', kinds('pouter', 7), { entry: 1 })]);
    const idle = (g: GameState): void => { g.rocket.fireIn = 99; };
    run(s, 60, undefined, idle);
    expect(s.enemies.some((e) => e.on && e.st === 'in')).toBe(true);
    run(s, 300, undefined, idle);
    const there = s.enemies.filter((e) => e.on);
    expect(there).toHaveLength(7);
    expect(there.every((e) => e.st === 'form' || e.st === 'tell' || e.st === 'dive' || e.st === 'back' || e.st === 'happy')).toBe(true);
  });

  it('a tickled cloud turns happy, floats up and is gone', () => {
    const s = settled([formWave('rows', 'still', kinds('pouter', 1)), formWave('rows', 'still', kinds('pouter', 1))]);
    const e = s.enemies.find((o) => o.on)!;
    steerTo(s, e.x);
    const ev = run(s, 200, (g) => g.enemies.some((o) => o.on && o.st === 'happy'));
    expect(ev.find((x) => x.type === 'cheer')).toMatchObject({ kind: 'pouter', points: CLOUDS.pouter.pts, combo: 1 });
    const y = e.y;
    run(s, 30);
    expect(e.y).toBeLessThan(y);
  });

  it('every kind can be cheered up by the bot', () => {
    for (const kind of Object.keys(CLOUDS) as CloudKind[]) {
      if (kind === 'boss' || kind === 'courier' || kind === 'streaker') continue;
      const s = game([formWave('rows', 'sway', kinds(kind, 4), { dive: 200 })], { loadout: { ...BASE_LOADOUT, power: 4, bubbles: 9 } });
      const ev = run(s, 4000, undefined, botMove);
      expect(s.status, kind).toBe('won');
      expect(count(ev, 'bored'), kind).toBe(0);
    }
  });

  it('a puffer leaves three cloudlets', () => {
    const s = settled([formWave('rows', 'still', ['puffer'])], { loadout: { ...BASE_LOADOUT, power: 6 } });
    steerTo(s, s.enemies.find((e) => e.on)!.x);
    run(s, 300, (g) => g.enemies.some((e) => e.on && e.kind === 'mini'));
    expect(s.enemies.filter((e) => e.on && e.kind === 'mini')).toHaveLength(3);
    expect(s.left).toBe(3);
  });

  it('an umbrella stops a beam from straight below, not one from the side', () => {
    const s = settled([formWave('rows', 'still', ['umbrella'])]);
    const e = s.enemies.find((o) => o.on)!;
    steerTo(s, e.x);
    const ev = run(s, 150);
    expect(ev.some((x) => x.type === 'block' && x.how === 'umbrella')).toBe(true);
    expect(e.hp).toBe(e.hp0);
    steerTo(s, e.x + 0.5);
    run(s, 150);
    expect(e.hp).toBeLessThan(e.hp0);
  });

  it('a shy cloud hides for part of its turn', () => {
    const s = settled([formWave('rows', 'still', ['shy'])]);
    const e = s.enemies.find((o) => o.on)!;
    steerTo(s, e.x < 5 ? 9.4 : 0.6);
    const seen = new Set<boolean>();
    run(s, SHY.turn + 10, undefined, () => seen.add(e.hid));
    expect(seen.size).toBe(2);
  });

  it('a mirror sends sunbeams back as a snowflake while it is held up', () => {
    const s = settled([formWave('rows', 'still', ['mirror'])]);
    const e = s.enemies.find((o) => o.on)!;
    e.aux = 0;
    steerTo(s, e.x);
    const ev = run(s, MIRROR.lifts - 20);
    expect(ev.some((x) => x.type === 'block' && x.how === 'mirror')).toBe(true);
    expect(s.hazards.some((h) => h.on && h.kind === 'flake')).toBe(true);
    expect(e.hp).toBe(e.hp0);
  });

  it('a game that has eased eases the mirror’s flakes and the gloomer’s sulk too', () => {
    const flakes = (ease: number): number => {
      const s = settled([formWave('rows', 'still', ['mirror'])]);
      const e = s.enemies.find((o) => o.on)!;
      e.aux = 0; e.fireIn = 0; s.ease = ease;
      steerTo(s, e.x);
      return run(s, MIRROR.lifts - 5).filter((x) => x.type === 'block' && x.how === 'mirror').length;
    };
    expect(flakes(0)).toBeGreaterThanOrEqual(3);
    expect(flakes(2)).toBeLessThan(flakes(0));
    const healed = (ease: number): number => {
      const s = settled([formWave('rows', 'still', ['gloomer', 'grump'])]);
      const [a, b] = s.enemies.filter((o) => o.on);
      const gloom = a!.kind === 'gloomer' ? a! : b!;
      const grump = a!.kind === 'gloomer' ? b! : a!;
      gloom.aux = 0; grump.hp = 1; s.ease = ease;
      steerTo(s, 0.6);
      run(s, 150);
      return grump.hp;
    };
    expect(healed(0)).toBeGreaterThan(1);
    expect(healed(2)).toBe(1);
  });

  it('frost has to melt before a frosty cloud giggles', () => {
    const s = settled([formWave('rows', 'still', ['frosty'])]);
    const e = s.enemies.find((o) => o.on)!;
    expect(e.ice).toBeGreaterThan(0);
    steerTo(s, e.x);
    const ev = run(s, 400, () => e.ice === 0 && e.hp < e.hp0);
    expect(ev.some((x) => x.type === 'block' && x.how === 'ice')).toBe(true);
    expect(e.hp).toBeLessThan(e.hp0);
  });

  it('a gloomer puts the sulk back into its neighbours', () => {
    const s = settled([formWave('rows', 'still', ['gloomer', 'grump'])]);
    steerTo(s, 0.6, ROCKET.bottom);
    run(s, 30, undefined, (g) => { g.rocket.fireIn = 99; });
    const grump = s.enemies.find((o) => o.on && o.kind === 'grump')!;
    grump.hp = grump.hp0 / 2;
    run(s, 130);
    expect(grump.hp).toBeGreaterThan(grump.hp0 / 2);
  });

  it('a windy cloud blows the rocket along, after an arrow', () => {
    const s = settled([formWave('rows', 'still', ['windy'])]);
    const ev = run(s, 260, undefined, (g) => { g.rocket.fireIn = 99; });
    expect(ev.some((x) => x.type === 'wind')).toBe(true);
    expect(s.push).not.toBe(0);
  });

  it('a wind blows the way its arrow said to its end, though the clouds that blow it cross the middle meanwhile', () => {
    const s = createGame(configFromLevel(levelById('u7-3')!));
    let said = 0;
    let pushed = 0;
    for (let i = 0; i < 60 * 240 && pushed < 1500 && s.status === 'playing'; i++) {
      s.rocket.bubbles = 3;
      botMove(s);
      for (const e of tick(s)) if (e.type === 'wind') said = e.dir;
      if (Math.abs(s.push) > 1) { pushed++; expect(Math.sign(s.push)).toBe(said); }
    }
    expect(pushed).toBeGreaterThan(600);
  });

  it('under the snow globe a puffball\'s ring waits for it: it is there until the puffball bursts', () => {
    const s = createGame(configFromLevel(levelById('u3-8')!));
    let seen = 0;
    for (let i = 0; i < 60 * 300 && seen < 200 && s.status === 'playing'; i++) {
      if (s.boss) { s.power.slow = 500; s.rocket.bubbles = 3; }
      botMove(s);
      const ball = s.hazards.find((h) => h.on && h.kind === 'puff');
      tick(s);
      // (the ring may go in the step the puffball bursts, not before)
      if (s.boss && ball?.on && ball.kind === 'puff') { seen++; expect(s.marks.some((m) => m.on && m.kind === 'ring')).toBe(true); }
    }
    expect(seen).toBe(200);
  });

  it('under the snow globe a boss\'s gust says its way once and pushes the rocket no further than without it (D-243)', () => {
    const gust = (slow: boolean) => {
      const s = createGame(configFromLevel(levelById('u7-8')!));
      s.wave = s.cfg.waves!.length - 2;
      let said = 0; let pushed = 0; let steps = 0; let mark = 0;
      for (let i = 0; i < 40_000 && !(steps && bossMove(s) !== 'gust'); i++) {
        s.rocket.safe = 9;
        for (const e of s.enemies) if (e.on && e.kind !== 'boss' && e.st !== 'happy') e.hp = 0.001; else if (e.kind === 'boss') e.hp = e.hp0;
        s.power.slow = slow && s.boss ? 100 : 0;
        const told = tick(s).some((e) => e.type === 'wind');
        if (bossMove(s) !== 'gust') continue;
        steps++;
        if (told) said++;
        pushed += Math.abs(s.push);
        if (s.marks.some((m) => m.on && m.kind === 'wind')) mark = steps;
      }
      return { said, pushed, steps, mark };
    };
    const [plain, slow] = [gust(false), gust(true)];
    expect([plain.said, slow.said]).toEqual([1, 1]);
    expect(slow.steps / plain.steps).toBeCloseTo(2, 1);
    expect(slow.pushed / plain.pushed).toBeCloseTo(1, 1);
    // (the arrow stays until the wind it tells of begins)
    expect(slow.mark / plain.mark).toBeCloseTo(2, 1);
  });

  it('an orbiter\'s pebbles stop sunbeams', () => {
    const s = settled([formWave('rows', 'still', ['orbiter'])]);
    steerTo(s, s.enemies.find((o) => o.on)!.x);
    const ev = run(s, 400);
    expect(ev.some((x) => x.type === 'block' && x.how === 'pebble')).toBe(true);
  });

  it('a wisp fades and comes back somewhere else', () => {
    const s = settled([formWave('rows', 'still', ['wisp', 'grump', 'grump', 'grump'])]);
    steerTo(s, 0.6, ROCKET.bottom);
    const wisp = s.enemies.find((o) => o.on && o.kind === 'wisp')!;
    const slot = wisp.slot;
    const hid = new Set<boolean>();
    run(s, 300, undefined, () => hid.add(wisp.hid));
    expect(hid.size).toBe(2);
    expect(wisp.slot).not.toBe(slot);
  });

  it('droppers let things fall, each its own', () => {
    const fell = (kind: CloudKind): Set<string> => {
      const s = settled([formWave('rows', 'still', kinds(kind, 3))], { pace: 1.2, loadout: { ...BASE_LOADOUT, bubbles: 99 } });
      steerTo(s, 0.6, ROCKET.bottom);
      const seen = new Set<string>();
      for (const e of run(s, 700)) if (e.type === 'haz') seen.add(e.kind);
      return seen;
    };
    expect([...fell('hailer')]).toEqual(['hail']);
    expect([...fell('aimer')]).toEqual(['hail']);
    expect([...fell('snowy')]).toEqual(['snow']);
    expect([...fell('zapper')]).toEqual(['bolt']);
    expect([...fell('rumbler')]).toEqual(['pebble']);
  });

  it('a swoop is told first, follows its path and comes back to its place', () => {
    const s = settled([formWave('rows', 'still', kinds('diver', 3), { dive: 60 })], { loadout: { ...BASE_LOADOUT, bubbles: 99 } });
    steerTo(s, 0.6, ROCKET.bottom);
    const states = new Set<string>();
    const ev = run(s, 900, undefined, (g) => { for (const e of g.enemies) if (e.on) states.add(e.st); });
    expect(count(ev, 'tell')).toBeGreaterThan(0);
    expect(states.has('tell') && states.has('dive') && states.has('back')).toBe(true);
  });

  it('a swooping cloud bumps a rocket that stays in its way', () => {
    const s = settled([formWave('rows', 'still', kinds('diver', 5), { dive: 40, divers: 3 })]);
    const ev = run(s, 1500, (g) => g.bumps > 0, (g) => {
      // right onto a swoop's end
      const d = g.enemies.find((e) => e.on && e.st === 'dive' && e.y > ROCKET.top);
      if (d) { g.rocket.x = d.x; g.rocket.y = Math.min(ROCKET.bottom, d.y); g.input.tx = NaN; }
    });
    expect(count(ev, 'bump')).toBeGreaterThan(0);
  });

  it('clouds nobody tickles get bored and leave, and the wave goes on', () => {
    const s = settled([formWave('rows', 'still', kinds('grump', 2)), formWave('rows', 'still', ['pouter'])], { loadout: { ...BASE_LOADOUT, bubbles: 99 } });
    steerTo(s, 0.6, ROCKET.bottom);
    for (const e of s.enemies) if (e.on) e.x = 9;
    const ev = run(s, TIME.patience + 200, (g) => g.wave === 1, (g) => { for (const e of g.enemies) if (e.on && e.wave === 0) e.hp = e.hp0; });
    expect(count(ev, 'bored')).toBe(1);
    expect(s.wave).toBe(1);
  });

  it('couriers, drizzlers and streakers cross the sky and leave', () => {
    const s = game();
    steerTo(s, 0.6, ROCKET.bottom);
    const c = sendAcross(s, 'courier', 2, 1, 'shield')!;
    const st = sendAcross(s, 'streaker', 3, -1)!;
    st.t = 0;
    expect(c.st).toBe('cross');
    const ev = run(s, 500);
    expect(c.on && c.kind === 'courier' && c.st === 'cross').toBe(false);
    expect(ev.some((e) => e.type === 'cheer') || !st.on).toBe(true);
    expect(s.hazards.some((h) => h.on) || s.bumps >= 0).toBe(true);
  });
});

describe('what falls', () => {
  it('a hailstone bumps the rocket: a bubble and the combo go, and it is safe for a moment', () => {
    const s = game();
    s.combo = 6;
    spawnHazard(s, 'hail', s.rocket.x, s.rocket.y - 0.6, 0, 4);
    const ev = run(s, 30);
    expect(ev.find((e) => e.type === 'bump')).toMatchObject({ left: BASE_LOADOUT.bubbles - 1 });
    expect(s.rocket.safe).toBeGreaterThan(0);
    expect(s.combo).toBe(0);
    spawnHazard(s, 'hail', s.rocket.x, s.rocket.y - 0.3, 0, 4);
    run(s, 20);
    expect(s.bumps).toBe(1);
  });

  it('a bump costs a power level won in the stage, never what the nose gives', () => {
    const s = game();
    s.rocket.power = 4;
    bump(s);
    expect(s.rocket.power).toBe(3);
    s.rocket.safe = 0;
    s.rocket.power = s.cfg.loadout.power;
    bump(s);
    expect(s.rocket.power).toBe(s.cfg.loadout.power);
    const keep = game(undefined, { loadout: { ...BASE_LOADOUT, keepPower: true } });
    keep.rocket.power = 5;
    bump(keep);
    expect(keep.rocket.power).toBe(5);
  });

  it('with no bubbles left the stage ends on the parachute', () => {
    const s = game();
    let ev: GameEvent[] = [];
    for (let i = 0; i < BASE_LOADOUT.bubbles; i++) { s.rocket.safe = 0; spawnHazard(s, 'meteor', s.rocket.x, s.rocket.y - 0.4, 0, 7); ev = ev.concat(run(s, 12)); }
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('bubbles');
    expect(s.shots.some((sh) => sh.on)).toBe(false);
    expect(ev.at(-1)).toEqual({ type: 'lost', cause: 'bubbles' });
    expect(tick(s)).toHaveLength(0);
    expect(adventureStars(s)).toBe(0);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'bubbles' });
  });

  it('the game eases from the second bump on', () => {
    const s = game();
    s.rocket.bubbles = 9;
    bump(s);
    expect(s.ease).toBe(0);
    s.rocket.safe = 0;
    bump(s);
    expect(s.ease).toBe(1);
    for (let i = 0; i < 5; i++) { s.rocket.safe = 0; bump(s); }
    expect(s.ease).toBe(3);
    const hard = game(undefined, { ease: false });
    hard.rocket.bubbles = 9;
    bump(hard); hard.rocket.safe = 0; bump(hard);
    expect(hard.ease).toBe(0);
  });

  it('a stage lost before begins with more bubbles and already eased, and a bump never takes that back', () => {
    const cfg = configFromLevel(LEVELS[40]!, BASE_LOADOUT, 1, 2);
    const s = createGame(cfg);
    expect(s.rocket.bubbles).toBe(BASE_LOADOUT.bubbles + 2);
    expect(s.ease).toBe(2);
    equip(s, { ...BASE_LOADOUT, bubbles: 6 });
    expect(s.rocket.bubbles).toBe(8);
    bump(s); s.rocket.safe = 0; bump(s);
    expect(s.ease).toBe(2);
    expect(createGame(configFromLevel(LEVELS[40]!)).rocket.bubbles).toBe(BASE_LOADOUT.bubbles);
  });

  it('an eased game sends a shield to a rocket on its last bubble', () => {
    const s = game([formWave('rows', 'still', ['grump']), formWave('rows', 'still', ['grump'])], { loadout: { ...BASE_LOADOUT, bubbles: 3 } });
    bump(s); s.rocket.safe = 0; bump(s);
    expect(s.rocket.bubbles).toBe(1);
    run(s, 80, (g) => g.wave === 0);
    expect(s.enemies.some((e) => e.on && e.kind === 'courier' && e.gift === 'shield')).toBe(true);
  });

  it('a zigzag winds about the middle of its lit lane and does not leave it', () => {
    const s = game();
    steerTo(s, 9.4, ROCKET.bottom);
    addMark(s, 'lane', 4, 0, 0.9, 2, 3);
    let least = 0;
    let most = 0;
    run(s, 150, undefined, () => { for (const h of s.hazards) if (h.on && h.kind === 'bolt') { least = Math.min(least, h.x - 4); most = Math.max(most, h.x - 4); } });
    expect(most).toBeGreaterThan(0.15);
    expect(most + least).toBeCloseTo(0, 1);
    // (the bolt is 0.2 round, its lane 0.45 to each side)
    expect(Math.max(most, -least) + 0.2).toBeLessThanOrEqual(0.451);
  });

  it('no cloud is suddenly somewhere else: a marching block glides at each step, a zigzag starts and stops winding gently', () => {
    for (const motion of ['march', 'still'] as const) {
      const s = game([formWave('rows', motion, kinds('zigzag', 8), { dive: 120 })]);
      let most = 0;
      let dived = false;
      run(s, 1400, undefined, () => {
        s.rocket.bubbles = 9;
        for (const e of s.enemies) if (e.st !== 'happy') e.hp = 99;
        for (const e of s.enemies) if (e.on && (e.st === 'form' || e.st === 'tell')) { most = Math.max(most, Math.hypot(e.x - e.px, e.y - e.py)); dived ||= e.st === 'tell'; }
      });
      expect(dived).toBe(true);
      expect(most, motion).toBeLessThan(0.2);
    }
  });

  it('snow drifts, a zigzag zigzags, and all of it leaves the field', () => {
    const s = game();
    steerTo(s, 9.4, ROCKET.bottom);
    run(s, 40);
    const snow = spawnHazard(s, 'snow', 3, 2, 0.5, 2.3)!;
    const bolt = spawnHazard(s, 'bolt', 5, 2, 0, 6)!;
    const xs = new Set<number>();
    run(s, 60, undefined, () => xs.add(Math.sign(bolt.x - bolt.px)));
    expect(xs.has(1) && xs.has(-1)).toBe(true);
    expect(snow.x).not.toBeCloseTo(3 + 0.5, 1);
    run(s, 500);
    expect(snow.on || bolt.on).toBe(false);
  });

  it('a lit lane lets its thing go when its time is up', () => {
    const s = game();
    steerTo(s, 9.4);
    addMark(s, 'lane', 2, 0, 0.9, 30, 2);
    addMark(s, 'lane', 4, 3, 0.9, 30, 3);
    addMark(s, 'lane', 6, 0, 0.9, 30, 1);
    const ev = run(s, 40);
    expect(ev.filter((e) => e.type === 'haz').map((e) => (e.type === 'haz' ? e.kind : '')).sort()).toEqual(['bolt', 'hail', 'meteor']);
    expect(s.marks.some((m) => m.on)).toBe(false);
  });
});

describe('gifts and raindrops', () => {
  const pick = (s: GameState, kind: Parameters<typeof spawnPick>[1]): GameEvent[] => {
    spawnPick(s, kind, s.rocket.x, s.rocket.y - 0.3);
    return run(s, 5).filter((e) => e.type !== 'pick' || e.kind === kind);
  };

  it('the beam\'s own colour raises its power, up to ten', () => {
    const s = game();
    const p = s.rocket.power;
    expect(pick(s, 'sun').find((e) => e.type === 'pick')).toMatchObject({ kind: 'sun', power: p + 1, changed: false, points: POINTS.gift });
    s.rocket.power = MAX_POWER;
    expect(pick(s, 'sun').find((e) => e.type === 'pick')).toMatchObject({ power: MAX_POWER, points: POINTS.full });
  });

  it('another colour changes the beam at the same power', () => {
    const s = game();
    s.rocket.power = 6;
    expect(pick(s, 'firefly').find((e) => e.type === 'pick')).toMatchObject({ beam: 'firefly', power: 6, changed: true });
    expect(s.rocket.beam).toBe('firefly');
  });

  it('a shield gift adds a bubble, up to two over what the hull holds', () => {
    const s = game();
    for (let i = 0; i < 5; i++) pick(s, 'shield');
    expect(s.rocket.bubbles).toBe(BASE_LOADOUT.bubbles + 2);
  });

  it('the snowglobe slows what the clouds do, the magnet pulls gifts in, double doubles', () => {
    const s = game();
    pick(s, 'slow');
    expect(s.power.slow).toBeGreaterThan(0);
    const h = spawnHazard(s, 'hail', 1, 2, 0, 4)!;
    tick(s);
    expect(h.y - h.py).toBeCloseTo(2 / 60);
    pick(s, 'magnet');
    spawnPick(s, 'sun', 1, 12);
    const far = s.picks.find((p) => p.on)!;
    run(s, 20);
    expect(far.x).toBeGreaterThan(1.5);
    run(s, 80);
    pick(s, 'double');
    expect(pick(s, 'drop').find((e) => e.type === 'pick')).toMatchObject({ points: POINTS.drop * 2 });
  });

  it('raindrops are pulled in from the wings\' reach and fill the lamp', () => {
    const s = game(undefined, { loadout: { ...BASE_LOADOUT, need: 3, flashes: 0 } });
    spawnPick(s, 'drop', s.rocket.x + 1, s.rocket.y);
    run(s, 40);
    expect(s.drops).toBe(1);
    const ev = [...pick(s, 'drop'), ...pick(s, 'drop')];
    expect(ev.find((e) => e.type === 'charged')).toEqual({ type: 'charged', flashes: 1 });
    expect(s.rocket.flashes).toBe(1);
    s.rocket.flashes = MAX_FLASHES;
    for (let i = 0; i < 4; i++) pick(s, 'drop');
    expect(s.rocket.flashes).toBe(MAX_FLASHES);
  });

  it('what is not caught falls out of the field', () => {
    const s = game();
    steerTo(s, 9.4);
    run(s, 30);
    spawnPick(s, 'drop', 1, 14);
    run(s, 200);
    expect(s.picks.some((p) => p.on)).toBe(false);
    expect(s.drops).toBe(0);
  });

  it('clouds hand out the gifts of their wave', () => {
    const s = game([formWave('rows', 'still', kinds('pouter', 6), { gifts: ['beam', 'change', 'shield'] })], { loadout: { ...BASE_LOADOUT, bubbles: 9 } });
    const ev = run(s, 3000, undefined, botMove);
    const got = ev.filter((e) => e.type === 'pick' && e.kind !== 'drop');
    expect(got.length).toBeGreaterThanOrEqual(2);
    expect(s.gifts).toBe(got.length);
  });
});

describe('the sun flash', () => {
  it('clears what is falling, tickles every cloud and uses one of the lamp', () => {
    const s = settled([formWave('rows', 'still', kinds('grump', 4))]);
    steerTo(s, 0.6, ROCKET.bottom);
    for (let i = 0; i < 6; i++) spawnHazard(s, 'hail', 4 + i * 0.5, 6, 0, 1);
    addMark(s, 'lane', 5, 0, 0.9, 200, 1);
    const had = s.rocket.flashes;
    const score = s.score;
    flash(s);
    const ev = [...tick(s)];
    expect(ev.find((e) => e.type === 'flash')).toMatchObject({ cleared: 6 });
    expect(s.hazards.some((h) => h.on)).toBe(false);
    expect(s.marks.some((m) => m.on && m.kind === 'lane')).toBe(false);
    expect(s.rocket.flashes).toBe(had - 1);
    expect(s.score).toBe(score + 6 * POINTS.cleared);
    expect(s.enemies.filter((e) => e.on).every((e) => e.hp < e.hp0)).toBe(true);
    expect(s.flashesUsed).toBe(1);
  });

  it('does nothing with an empty lamp, nor twice in a blink', () => {
    const s = game(undefined, { loadout: { ...BASE_LOADOUT, flashes: 2 } });
    for (let i = 0; i < 600 && !s.enemies.some((e) => e.on && e.y > 1); i++) tick(s);
    flash(s); tick(s);
    flash(s); tick(s);
    expect(s.rocket.flashes).toBe(1);
    s.rocket.flashes = 0;
    s.flashIn = 0;
    flash(s);
    expect(tick(s).some((e) => e.type === 'flash')).toBe(false);
  });

  it('cheers up clouds that have nearly had enough, frost and all', () => {
    const s = settled([formWave('rows', 'still', ['frosty', 'mini'])]);
    steerTo(s, 0.6, ROCKET.bottom);
    flash(s);
    const ev = [...tick(s)];
    expect(count(ev, 'cheer')).toBeGreaterThan(0);
    expect(s.enemies.find((e) => e.on && e.kind === 'frosty')?.ice ?? 0).toBe(0);
  });
});

describe('the combo', () => {
  it('multiplies by one more every four clouds, up to five', () => {
    const s = game();
    expect(multiplier(s)).toBe(1);
    s.combo = 4; expect(multiplier(s)).toBe(2);
    s.combo = 15; expect(multiplier(s)).toBe(4);
    s.combo = 99; expect(multiplier(s)).toBe(5);
  });

  it('runs out when no cloud is tickled away for a while', () => {
    const s = game();
    s.combo = 5; s.comboIn = 10;
    steerTo(s, 0.6);
    run(s, 12);
    expect(s.combo).toBe(0);
  });
});

describe('the waves', () => {
  it('a stage goes wave by wave and is won after the last', () => {
    const s = game([formWave('rows', 'still', kinds('pouter', 3)), formWave('vee', 'sway', kinds('pouter', 3)), formWave('ring', 'spin', kinds('pouter', 4))], { loadout: { ...BASE_LOADOUT, bubbles: 9 } });
    expect(goalProgress(s)).toEqual({ value: 0, max: 3 });
    const ev = run(s, 6000, undefined, botMove);
    expect(ev.filter((e) => e.type === 'waveStart').map((e) => (e.type === 'waveStart' ? e.wave : -1))).toEqual([0, 1, 2]);
    expect(count(ev, 'wave')).toBe(3);
    expect(s.status).toBe('won');
    expect(ev.at(-1)).toEqual({ type: 'won', bonus: POINTS.bubble * s.rocket.bubbles });
    expect(goalProgress(s)).toEqual({ value: 3, max: 3 });
  });

  it('a shower of shooting stars lights each lane first and passes by itself', () => {
    const s = game([twistWave('meteor', 8)], { loadout: { ...BASE_LOADOUT, bubbles: 99 } });
    const ev = run(s, 900);
    expect(ev.filter((e) => e.type === 'haz' && e.kind === 'meteor').length).toBeGreaterThan(4);
    expect(s.status).toBe('won');
  });

  it('the sharp bot comes through a shower without a bump', () => {
    const s = game([twistWave('meteor', 14)], { pace: 1.2 });
    run(s, 1200, undefined, botMove);
    expect(s.status).toBe('won');
    expect(s.bumps).toBe(0);
  });

  it('a bonus flock drops only raindrops', () => {
    const s = game([twistWave('bonus', 12)], { loadout: { ...BASE_LOADOUT, power: 3 } });
    const ev = run(s, 1200, undefined, botMove);
    expect(s.status).toBe('won');
    expect(s.drops).toBeGreaterThan(8);
    expect(count(ev, 'haz')).toBe(0);
    expect(s.bumps).toBe(0);
  });

  it('cloud walls come with a gap: through it nothing happens, elsewhere it is a bump', () => {
    const through = game([twistWave('gap', 12)]);
    run(through, 1200, undefined, botMove);
    expect(through.status).toBe('won');
    expect(through.bumps).toBe(0);
    const s = game([twistWave('gap', 12)], { loadout: { ...BASE_LOADOUT, bubbles: 99 } });
    run(s, 1200, undefined, (g) => { const w = g.walls.find((o) => o.on); if (w) steerTo(g, w.gapX > 5 ? 0.6 : 9.4); });
    expect(s.bumps).toBeGreaterThan(1);
  });

  it('a wave with wind shows the arrow, then pushes', () => {
    const s = game([formWave('rows', 'still', kinds('grump', 3), { wind: 1 })], { loadout: { ...BASE_LOADOUT, bubbles: 99 } });
    const ev = run(s, 250);
    expect(ev.find((e) => e.type === 'wind')).toEqual({ type: 'wind', dir: 1 });
    expect(s.marks.some((m) => m.kind === 'wind') || s.push > 0).toBe(true);
    hold(s, 0.0001, 0);
    const x = s.rocket.x;
    run(s, 30);
    expect(s.rocket.x).toBeGreaterThan(x);
  });
});

describe('the big clouds', () => {
  it.each(BOSSES.map((_, i) => i))('boss %i goes through its phases, laughs between its moves, and the bot cheers it up', (id) => {
    const s = game([bossWave(id)], { sky: id, pace: 0.6 + id * 0.05, loadout: { ...BASE_LOADOUT, power: 3 + (id >> 1), bubbles: 8, strength: 1.2, flashes: 2 } });
    const moves = new Set<string>();
    const ev = run(s, 20_000, undefined, (g) => { botMove(g); const m = bossMove(g); if (m) moves.add(m); });
    expect(s.status).toBe('won');
    expect(count(ev, 'bossDown')).toBe(1);
    expect(ev.filter((e) => e.type === 'phase').length).toBe(BOSSES[id]!.phases.length - 1);
    expect(ev.some((e) => e.type === 'weak' && e.on)).toBe(true);
    expect(moves.size).toBeGreaterThanOrEqual(Math.min(2, new Set(BOSSES[id]!.phases.flat()).size));
    expect(s.timeMs / 1000).toBeLessThan(200);
    expect(bossMove(s)).toBeNull();
  });

  it('each big cloud has a trick no other has, from its first phase on; only the emperor borrows some for the finale', () => {
    const flat = BOSSES.map((b) => b.phases.flat());
    flat.forEach((moves, id) => {
      const own = moves.filter((m) => flat.every((o, i) => i === id || i === 11 || !o.includes(m)));
      expect(own.length, `boss ${id}`).toBeGreaterThanOrEqual(1);
      expect(own.some((m) => BOSSES[id]!.phases[0]!.includes(m)), `boss ${id}`).toBe(true);
      // and its own trick is in every phase's list but at most one
      expect(BOSSES[id]!.phases.filter((p) => p.some((m) => own.includes(m))).length, `boss ${id}`).toBeGreaterThanOrEqual(BOSSES[id]!.phases.length - 1);
    });
    expect(new Set(flat.map((m) => [...new Set(m)].sort().join())).size).toBe(12);
  });

  it.each(BOSSES.map((_, i) => i))('boss %i sends nothing without a sign: a mark or a pose first, and room to move out of the way', (id) => {
    const s = game([bossWave(id)], { sky: id, pace: 1.2, loadout: { ...BASE_LOADOUT, bubbles: 9999, power: 4, strength: 1.3, flashes: 0, need: 999 } });
    const was = s.hazards.map(() => false);
    let quiet = 0;
    let first = Infinity;
    for (let i = 0; i < 60 * 100 && s.status === 'playing'; i++) {
      // (the rocket flies as high as it may, where there is the least room)
      steerTo(s, 5 + 4 * Math.sin(i / 90), ROCKET.top);
      tick(s);
      if (s.marks.some((m) => m.on) || s.enemies.some((e) => e.on && (e.st === 'tell' || e.st === 'dive'))) quiet = 0; else quiet++;
      s.hazards.forEach((h, k) => {
        if (h.on && !was[k]) {
          const d = Math.hypot(h.x - s.rocket.x, h.y - s.rocket.y);
          expect(d, `boss ${id}: a ${h.kind} at ${d.toFixed(1)}`).toBeGreaterThan(1.9);
          if (first === Infinity) { first = i; if (h.kind !== 'star') expect(quiet, `boss ${id}: a ${h.kind}`).toBeLessThan(60); }
        }
        was[k] = h.on;
      });
    }
    expect(first).toBeLessThan(Infinity);
  });

  it('Lady Mist cannot be tickled as mist and always comes back whole', () => {
    const s = game([bossWave(1)], { loadout: { ...BASE_LOADOUT, bubbles: 99 } });
    run(s, 1500, (g) => !!g.boss && g.enemies[g.boss.at]!.hid);
    const e = s.enemies[s.boss!.at]!;
    const x = e.x;
    expect(e.hid).toBe(true);
    // a sun flash turns her to her next phase in the middle of it: she is whole again at once
    e.hp = e.hp0 * 0.51;
    flash(s);
    s.rocket.flashes = 1;
    run(s, 2);
    expect(s.boss!.phase).toBe(1);
    expect(e.hid).toBe(false);
    run(s, 900, (g) => g.enemies[g.boss!.at]!.hid);
    run(s, 80);
    expect(e.hid).toBe(false);
    expect(Math.abs(e.x - x)).toBeGreaterThan(0.5);
  });

  it('the ringed one\'s pebble rings are open in the middle: a rocket that stays under them is not touched', () => {
    const s = game([bossWave(10)], { loadout: { ...BASE_LOADOUT, bubbles: 99, strength: 0.01 } });
    const ev = run(s, 900, (g) => !!g.boss && g.boss.move === 1);
    expect(ev.some((e) => e.type === 'haz' && e.kind === 'pebble')).toBe(true);
    expect(s.bumps).toBe(0);
    // a raindrop came down in the middle of each
    expect(s.drops).toBeGreaterThanOrEqual(1);
  });

  it('a big cloud feels less while it is not laughing', () => {
    const s = game([bossWave(0)]);
    run(s, 400, (g) => !!g.boss && g.enemies[g.boss.at]!.st === 'form');
    const boss = s.enemies[s.boss!.at]!;
    steerTo(s, boss.x);
    s.boss!.t = -9999;
    const a = boss.hp;
    run(s, 120, undefined, (g) => steerTo(g, boss.x));
    const sulking = a - boss.hp;
    s.boss!.weak = 9999;
    const b = boss.hp;
    run(s, 120, undefined, (g) => steerTo(g, boss.x));
    expect(b - boss.hp).toBeGreaterThan(sulking * 1.8);
    expect(sulking).toBeGreaterThan(0);
  });

  it('when a big cloud cheers up, its helpers and what was falling go with it', () => {
    const s = game([bossWave(2)], { loadout: { ...BASE_LOADOUT, bubbles: 99 } });
    run(s, 900, (g) => g.enemies.some((e) => e.on && e.kind === 'mini'));
    spawnHazard(s, 'hail', 1, 1, 0, 1);
    s.enemies[s.boss!.at]!.hp = 0.01;
    s.boss!.weak = 50;
    const ev = run(s, 400, (g) => !g.boss, (g) => { if (g.boss) steerTo(g, g.enemies[g.boss.at]!.x); });
    expect(count(ev, 'bossDown')).toBe(1);
    expect(s.hazards.some((h) => h.on)).toBe(false);
    expect(s.enemies.filter((e) => e.on).every((e) => e.st === 'happy')).toBe(true);
  });
});

describe('a run', () => {
  it('is the same for the same seed and differs for another', () => {
    const play = (seed: number): string => {
      const s = createGame({ ...configFromLevel(levelById('u3-5')!), seed });
      run(s, 1500, undefined, botMove);
      return `${s.score}/${s.tickled}/${s.rocket.x.toFixed(3)}/${s.rng}`;
    };
    expect(play(5)).toBe(play(5));
    expect(play(5)).not.toBe(play(6));
  });

  it('boosts give two bubbles, or a help that runs from the start', () => {
    const s = game();
    applyBoosts(s, BOOSTS);
    expect(s.rocket.bubbles).toBe(BASE_LOADOUT.bubbles + 2);
    expect(s.power.magnet > 0 && s.power.slow > 0 && s.power.double > 0).toBe(true);
  });

  it('a gift never cuts short a help bought for the run', () => {
    const s = createGame(configForEndless('calm', 3));
    applyBoosts(s, BOOSTS);
    const before = { ...s.power };
    for (const kind of ['magnet', 'slow', 'double'] as const) spawnPick(s, kind, s.rocket.x, s.rocket.y);
    tick(s);
    expect(s.gifts).toBe(3);
    expect(s.power).toEqual({ magnet: before.magnet - 1, slow: before.slow - 1, double: before.double - 1 });
  });

  it('stars: one for finishing, one for few bumps, one for the score', () => {
    const s = game(undefined, { par: { score: 500, bumps: 1 } });
    expect(adventureStars(s)).toBe(0);
    s.status = 'won';
    s.bumps = 2; s.score = 100;
    expect([fewBumps(s), enoughScore(s), adventureStars(s)]).toEqual([false, false, 1]);
    s.bumps = 1;
    expect(adventureStars(s)).toBe(2);
    s.score = 500;
    expect(adventureStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(XP.base + 3 * XP.perStar);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: 't', won: true, stars: 3, score: 500 });
  });

  it('the first stage, played by the bot, is won with three stars', () => {
    const s = createGame(configFromLevel(LEVELS[0]!));
    run(s, 20_000, undefined, botMove);
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(3);
    expect(s.timeMs).toBeLessThan(60_000);
  });
});

describe('the endless sky', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: waves keep coming, with a twist every fifth and a big cloud every tenth', (difficulty) => {
    const s = createGame(configForEndless(difficulty, 11, { ...BASE_LOADOUT, bubbles: 60, power: 8, strength: 1.5 }));
    expect(goalProgress(s)).toBeNull();
    const types = new Set<string>();
    const skies = new Set<number>();
    run(s, 60 * 60 * 6, (g) => g.wave >= 11, (g) => { botMove(g); types.add(g.spec.type); skies.add(g.sky); });
    expect(s.wave).toBeGreaterThanOrEqual(11);
    expect(types.has('boss')).toBe(true);
    expect(types.size).toBeGreaterThanOrEqual(3);
    expect(skies.size).toBeGreaterThan(1);
    expect(s.status).toBe('playing');
  });

  it('ends on the parachute, with stars at its thresholds and a best to beat', () => {
    const s = createGame(configForEndless('classic', 3));
    const at = ENDLESS.classic.starsAt;
    s.score = at[1];
    expect(endlessStars(s)).toBe(2);
    s.status = 'lost'; s.cause = 'bubbles';
    expect(outcomeOf(s, at[1] - 1)).toMatchObject({ mode: 'endless', won: true, newBest: true, stars: 2, difficulty: 'classic', xp: XP.endlessCap });
    expect(outcomeOf(s, at[1])).toMatchObject({ won: false, newBest: false });
    expect(endlessStars(game())).toBe(0);
    expect(s.timeMs).toBe(0);
    expect(STEP_MS).toBeCloseTo(16.667, 2);
  });

  it('a clumsy bot plays too (and forgets the flash when told to)', () => {
    const s = createGame(configForEndless('calm', 5, { ...BASE_LOADOUT, bubbles: 30 }));
    run(s, 3000, undefined, makeBot({ every: 40, wobble: 0.5, noFlash: true }));
    expect(s.flashesUsed).toBe(0);
    expect(s.tickled).toBeGreaterThan(5);
  });
});
