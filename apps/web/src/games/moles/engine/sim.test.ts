import { describe, it } from 'vitest';
import { LEVELS } from './levels';
import { configFromLevel, configForEndless } from './config';
import { createGame, tick } from './game';
import { botMove, SHARP, SMALL, type Skill } from './bot';
import { adventureStars } from './scoring';
import { scriptWorth } from './script';

const MID: Skill = { react: 30, every: 28 };
describe('sim', () => {
  it('levels', () => {
    for (const l of LEVELS) {
      const out: string[] = [];
      for (const [name, skill] of [['sharp', SHARP], ['mid', MID], ['small', SMALL]] as const) {
        const s = createGame(configFromLevel(l));
        const w = scriptWorth(s.script);
        if (name === 'sharp') out.push(`${l.id} ${l.goal.kind}:${l.goal.n} n=${w.moles} gold=${w.golds} worth=${w.worth} par=${s.cfg.par.score} script=${s.script.length} |`);
        while (s.status === 'playing') { botMove(s, skill); tick(s); }
        out.push(`${name}: ${s.status}${s.cause ? '/' + s.cause : ''} *${adventureStars(s)} sc=${s.score} t=${s.tickled} g=${s.golds} mis=${s.mistakes} left=${s.script.length - s.next} |`);
      }
      console.log(out.join(' '));
    }
  });
  it('endless', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      for (const [name, skill] of [['sharp', SHARP], ['mid', MID], ['small', SMALL]] as const) {
        for (const seed of [1, 2]) {
          const s = createGame(configForEndless(d, seed));
          let n = 0; const marks: string[] = [];
          while (s.status === 'playing' && n < 60 * 600) { botMove(s, skill); tick(s); n++; if (n % 3600 === 0) marks.push(`${n / 3600}m:${s.score}/w${s.wave}/c${s.carrots}`); }
          console.log(d, name, seed, s.status, s.cause ?? '', 'score', s.score, 'wave', s.wave, 'sec', Math.round(n / 60), 'stolen', s.stolen, marks.join(' '));
        }
      }
    }
  });
});
