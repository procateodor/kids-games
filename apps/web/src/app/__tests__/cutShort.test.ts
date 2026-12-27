import { matchRoutes, type RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routes } from '../router';

/** Where an address of a run leads when it is cut short or mistyped: never to „Pagina aceasta nu există” for a game there is. */
const asked = (path: string) => {
  const { route } = matchRoutes(routes as RouteObject[], path)!.at(-1)!;
  if (typeof route.loader !== 'function') return route.path;
  const to = (route.loader as () => Response)();
  return [to.headers.get('Location'), to.headers.get('X-Remix-Replace')];
};

describe('an address of a run that names no run', () => {
  it.each([
    ['/joaca/', '/jocuri/'], ['/joaca', '/jocuri/'], ['/joaca/goana/', '/jocuri/goana/'], ['/joaca/goana', '/jocuri/goana/'],
    ['/joaca/goana/nivel/', '/jocuri/goana/'], ['/joaca/goana/fara-sfarsit/', '/jocuri/goana/'], ['/joaca/goana/altceva', '/jocuri/goana/'],
  ])('%s leads to %s, in its place in the history', (path, to) => { expect(asked(path)).toEqual([to, 'true']); });

  it('leaves the runs, and a game there is not, as they are', () => {
    expect(['/joaca/goana/nivel/u1-1', '/joaca/goana/fara-sfarsit/calm', '/joaca/goana/in-doi', '/joaca/nimic/'].map(asked))
      .toEqual(['/joaca/goana/nivel/:levelId', '/joaca/goana/fara-sfarsit/:difficulty', '/joaca/goana/in-doi', '*']);
  });
});
