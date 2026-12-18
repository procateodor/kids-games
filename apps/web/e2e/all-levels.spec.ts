import { expect, test } from '@playwright/test';
import { level, openLevel, playBalanceExample, playNavScript, success, touchPress, clickPress } from './support/play';
import { LEVELS } from './support/catalog';

/**
 * doc 14 §3: every level of Țup's Path and Martinel's Scale is played through the interface with the solver's first solution, found by
 * the test ids derived from anchors. Run on the touch projects only (the tablet): taps are real touch pointer events.
 * The desktop project covers mouse and keyboard in the per-game specs; the whiteboard repeats the tablet's input.
 */
test.skip(() => test.info().project.name !== 'tablet', 'all-levels runs on the tablet project');

const NAV = 'drumul-lui-tup';
const BAL = 'balanta-lui-martinel';
// every level of the two games, the new ones of D-120 too
const ids = (p: string) => LEVELS.filter((l) => l.id.startsWith(`${p}-`)).map((l) => l.id).sort();

for (const id of ids('nav')) {
  test(`${id}: the solver's script, tapped`, async ({ page, hasTouch }) => {
    test.setTimeout(60_000);
    const l = level(NAV, id);
    const commands = (l.verified.example as string[]).map((k) => { const [dir, t] = k.split('*'); return { dir: dir!, times: Number(t ?? 1) }; });
    const script = l.config.control.mode === 'direct'
      ? commands.map((command) => ({ type: 'move', command }))
      : [...commands.map((command) => ({ type: 'append', command })), { type: 'run' }];
    await openLevel(page, NAV, id);
    await playNavScript(page, script, hasTouch ? touchPress : clickPress);
    await success(page);
    // the solver's script is a shortest plan: the scene shows the „drumul cel mai scurt” leaf (D-102), never a score
    if (l.config.control.mode === 'program') await expect(page.getByTestId('shortest-leaf')).toBeAttached();
  });
}

for (const id of ids('bal')) {
  test(`${id}: every required verified example, tapped`, async ({ page, hasTouch }) => {
    test.setTimeout(90_000);
    const l = level(BAL, id);
    await openLevel(page, BAL, id);
    for (const ex of l.verified.examples.slice(0, l.config.goal.distinctSolutions)) await playBalanceExample(page, l.config, ex, hasTouch ? touchPress : clickPress);
    await success(page);
  });
}
