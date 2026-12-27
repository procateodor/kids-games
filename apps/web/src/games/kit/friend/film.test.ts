import { describe, expect, it } from 'vitest';
import { FRIEND as CATCH } from '../../catch/friend';
import { FRIEND as CLOUD } from '../../cloud/friend';
import { FRIEND as HIGHWAY } from '../../highway/friend';
import { FRIEND as HILLS } from '../../hills/friend';
import { FRIEND as JET } from '../../jet/friend';
import { FRIEND as ROCKET } from '../../rocket/friend';
import { FRIEND as RUNNER } from '../../runner/friend';
import { FRIEND as SNAKE } from '../../snake/friend';
import { FRIEND as GUARDIANS } from '../../guardians/friend';
import { FRIEND as SPLASH } from '../../splash/friend';
import * as catchGame from '../../catch/engine/game';
import * as cloudGame from '../../cloud/engine/game';
import * as highwayGame from '../../highway/engine/game';
import * as hillsGame from '../../hills/engine/game';
import * as jetGame from '../../jet/engine/game';
import * as rocketGame from '../../rocket/engine/game';
import * as runnerGame from '../../runner/engine/game';
import * as snakeGame from '../../snake/engine/game';
import { configFromLevel as catchCfg } from '../../catch/engine/config';
import { configFromLevel as cloudCfg } from '../../cloud/engine/config';
import { configFromLevel as highwayCfg } from '../../highway/engine/config';
import { configFromLevel as hillsCfg } from '../../hills/engine/config';
import { configFromLevel as jetCfg } from '../../jet/engine/config';
import { configFromLevel as rocketCfg } from '../../rocket/engine/config';
import { configFromLevel as runnerCfg } from '../../runner/engine/config';
import { configFromLevel as snakeCfg } from '../../snake/engine/config';
import { LEVELS as CATCH_LEVELS } from '../../catch/engine/levels';
import { LEVELS as CLOUD_LEVELS } from '../../cloud/engine/levels';
import { LEVELS as HIGHWAY_LEVELS } from '../../highway/engine/levels';
import { LEVELS as HILLS_LEVELS } from '../../hills/engine/levels';
import { LEVELS as JET_LEVELS } from '../../jet/engine/levels';
import { LEVELS as ROCKET_LEVELS } from '../../rocket/engine/levels';
import { LEVELS as RUNNER_LEVELS } from '../../runner/engine/levels';
import { LEVELS as SNAKE_LEVELS } from '../../snake/engine/levels';
import type { FilmOf } from './film';
import { LEAD_MS, Reel, TAIL_MS, copy, through } from './reel';
import type { Friend } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any -- eight games by one test */
const GAMES: ReadonlyArray<[string, Friend, { createGame(cfg: any): any; tick(s: any): unknown }, (l: any) => unknown, readonly unknown[]]> = [
  ['cloud', CLOUD, cloudGame, cloudCfg, CLOUD_LEVELS],
  ['runner', RUNNER, runnerGame, runnerCfg, RUNNER_LEVELS],
  ['highway', HIGHWAY, highwayGame, highwayCfg, HIGHWAY_LEVELS],
  ['jet', JET, jetGame, jetCfg, JET_LEVELS],
  ['rocket', ROCKET, rocketGame, rocketCfg, ROCKET_LEVELS],
  ['hills', HILLS, hillsGame, hillsCfg, HILLS_LEVELS],
  ['snake', SNAKE, snakeGame, snakeCfg, SNAKE_LEVELS],
  ['catch', CATCH, catchGame, catchCfg, CATCH_LEVELS],
];

/** A child who plays for a while, then lets go of everything until it is lost (or, where that loses nothing, plays only now and then). */
function losing(film: FilmOf<any>, game: (typeof GAMES)[number][2], cfg: unknown, playsFor: number): { lost: any; reel: Reel<any> } {
  const s = game.createGame(cfg);
  const reel = new Reel<any>();
  const play = film.player();
  for (let ms = 0; film.live(s) && ms < 150_000;) {
    if (ms < playsFor || (film.touch === 'board' && ms % 9000 < 1500)) play(s); else game.tick(s);
    ms += film.stepMs(s);
    reel.step(s, film.stepMs(s));
  }
  return { lost: s, reel };
}
const find = (reel: Reel<any>, film: FilmOf<any>) => { const it = reel.find(film); let r = it.next(); while (!r.done) r = it.next(); return r.value; };

describe('the film of the place where a child lost', () => {
  it.each(GAMES)('%s: it is the child’s own run, taken over before the loss, and the friend truly comes through', (_name, friend, game, cfgOf, levels) => {
    const film = friend.film!;
    let films = 0;
    // (some levels forgive a child who lets go, or are won by it: a few are tried until two are lost)
    for (const level of levels) {
      if (films === 2) break;
      const { lost, reel } = losing(film, game, cfgOf(level), 9000);
      if (film.live(lost) || film.won(lost)) continue;
      const shot = find(reel, film);
      if (!shot) continue;
      films++;
      expect(shot.ms).toBeGreaterThanOrEqual(LEAD_MS);
      // the very level the child is on, and not the run itself: that one stays as it was lost
      expect(shot.from.cfg).toBe(film.again && film.place && film.place(shot.from) !== film.place(lost) ? shot.from.cfg : lost.cfg);
      expect(shot.from).not.toBe(lost);
      expect(film.live(shot.from)).toBe(true);
      expect(film.late?.(lost) || through(film, copy(shot.from), shot.ms)).toBe(true);
      if (film.place && film.touch !== 'board') {
        // it goes past the place
        const s = copy(shot.from);
        const play = film.player();
        for (let ms = 0; ms < shot.ms + TAIL_MS && film.live(s); ms += film.stepMs(s)) play(s);
        if (!film.won(s)) expect(film.place(s)).toBeGreaterThan(film.place(shot.from));
      }
      // told again, it is the same
      const a = copy(shot.from);
      const b = copy(shot.from);
      const one = film.player();
      const two = film.player();
      for (let i = 0; i < 60; i++) { one(a); two(b); }
      expect(a).toEqual(b);
    }
    expect(films).toBeGreaterThan(0);
  });

  it('keeps nothing of a run it cannot copy, and says so by having no film', () => {
    const reel = new Reel<any>();
    const s = { cfg: {}, f: () => 0 };
    reel.step(s, 700);
    reel.step(s, 700);
    expect(find(reel, CLOUD.film!)).toBeNull();
  });
});

it('shows its keys in the order they lie on the glass (TouchPad.tsx): across under the left thumb, up and down under the right one', () => {
  for (const friend of [SNAKE, RUNNER, GUARDIANS, SPLASH]) expect(friend.film!.ways).toEqual(['left', 'right', 'up', 'down']);
});
