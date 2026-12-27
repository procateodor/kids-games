import { lowest, needOf, spotOpen, toolFits, trayTools } from './game';
import type { GameState, Tool } from './types';

/** What helps the friend in the tub now (D-275): a treat of the tray; or a place to rub, and first the tool for it where the one in hand fits nothing. */
export type Way = { do: 'feed'; i: number } | { do: 'rub'; x: number; y: number; r: number; tool: Tool | null };

export function wayOn(s: GameState): Way | null {
  if (s.status !== 'playing') return null;
  if (s.phase === 'feed') {
    const i = s.friend.choices.indexOf(s.friend.wants[s.friend.fed]!);
    return i < 0 ? null : { do: 'feed', i };
  }
  if (s.phase !== 'wash') return null;
  const tool = toolFits(s) ? s.tool : lowest(s);
  if (!tool || !trayTools(s).includes(tool)) return null;
  // the largest that waits for this tool: the easiest to rub
  let best = null;
  for (const sp of s.friend.spots) if (spotOpen(s, sp) && needOf(sp) === tool && (!best || sp.r > best.r)) best = sp;
  return best && { do: 'rub', x: best.x, y: best.y, r: best.r, tool: tool === s.tool ? null : tool };
}
