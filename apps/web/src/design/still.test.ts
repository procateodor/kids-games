import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// An element without a transition of its own has `all 0s`: given any duration at all, each change of it is drawn first as
// it was before, one frame long (in Bucățele the last piece lay in the tray while the finished picture stood there).
it.each(['global.css', '../../../../packages/ui/src/styles/poiana.css'])('with motion off nothing has a transition, however short (%s)', (file) => {
  const css = readFileSync(join(import.meta.dirname, file), 'utf8');
  expect([...css.matchAll(/transition-duration:\s*([^;]+?)\s*!important/g)].map((m) => m[1])).toEqual(['0s']);
});
