import { describe, expect, it } from 'vitest';
import { FRIEND as pairs } from '../../pairs/friend';
import { FRIEND as blocks } from '../../blocks/friend';
import { FRIEND as match } from '../../match/friend';
import { FRIEND as sort } from '../../sort/friend';
import { FRIEND as bubbles } from '../../bubbles/friend';
import { FRIEND as pieces } from '../../pieces/friend';
import { FRIEND as tidy } from '../../tidy/friend';
import { FRIEND as care } from '../../care/friend';
import { FRIEND as howmany } from '../../howmany/friend';
import { FRIEND as quiz } from '../../quiz/friend';
import { FRIEND as words } from '../../words/friend';
import { FRIEND as snap } from '../../snap/friend';
import { FRIEND as heroes } from '../../heroes/friend';
import { TIPS_BOARD } from './tips.board.ro';
import type { Feed, Friend } from './types';

/** The games' engines are read by name: thirteen of them, with the same few functions each. */
/* eslint-disable @typescript-eslint/no-explicit-any */
const quiet: Feed = { near() {}, did() {}, busy() {}, wrong() {} };
const GAMES: Record<string, Friend<any, any, any>> = { pairs, blocks, match, sort, bubbles, pieces, tidy, care, howmany, snap, heroes, quiz, words };
/** Each level's run, and a clumsy player for it: the test player, who lets most of its turns pass. */
async function runs(g: string): Promise<Array<{ s: any; step(): readonly any[] }>> {
  if (g === 'words') {
    const { level, run } = await import('../../words/dev/testing') as any;
    void run;
    const { LEVELS } = await import('../../words/engine/levels');
    const { tick } = await import('../../words/engine/game');
    return LEVELS.filter((_, i) => i % 6 === 0).map((l) => { const s = level(l.id); return { s, step: () => tick(s) }; });
  }
  const [game, config, levels, bot] = await Promise.all([
    import(`../../${g}/engine/game.ts`), (g === 'snap' ? import('../../snap/engine/game') : import(`../../${g}/engine/config.ts`)), import(`../../${g}/engine/levels.ts`), import(`../../${g}/engine/bot.ts`)]) as any[];
  const mind = bot.newMind?.();
  return levels.LEVELS.filter((_: unknown, i: number) => i % 5 === 0).map((def: any) => {
    const s = g === 'quiz' ? null : game.createGame(g === 'heroes' ? config.configFromLevel(def) : config.configFromLevel(def, 7));
    let n = 0;
    return { s, step: () => {
      const turn = n++ % 90 < 30;
      if (g === 'blocks') { if (n % 30) return []; const m = bot.botMove(s); return m ? game.place(s, m.slot, m.x, m.y) : []; }
      const own: any[] = [];
      if (turn && g === 'pairs') { const id = bot.botTurn(s); if (id !== null) own.push(...game.turn(s, id)); }
      else if (turn && g === 'sort') { const i = n % 12 ? null : bot.botPress(s); if (i !== null) own.push(...game.press(s, i)); }
      else if (turn && g !== 'pairs' && g !== 'sort') bot.botMove(s, mind);
      return [...own, ...game.tick(s)];
    } };
  });
}

describe('what a friend says in the thinking games', () => {
  it.each(Object.keys(GAMES).filter((g) => g !== 'quiz'))('%s: every tip asked for through its levels has its words', async (g) => {
    const friend = GAMES[g]!;
    const said = new Set<string>();
    for (const { s, step } of await runs(g)) {
      friend.begin?.(s);
      for (let i = 0; i < 1500 && s.status === 'playing'; i++) {
        friend.hear?.(step(), s, quiet);
        if (i % 45 === 0 && (friend.waits?.(s) ?? true)) { const t = friend.tip?.(s); if (t) said.add(t); }
      }
    }
    expect([...said].filter((id) => !TIPS_BOARD[id])).toEqual([]);
    expect(said.size).toBeGreaterThan(0);
    if (process.env.TELL) console.log(g, [...said].join(' '));
  });
});
