import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { laterComes } from './come';
import { configFromLevel } from './engine/config';
import { createGame } from './engine/game';
import { LEVELS, levelById } from './engine/levels';
import { BEE, COL, HIVE, JAR, ROW } from './engine/types';
import { readPalette } from './render/palette';

afterEach(cleanup);

describe('the helpers’ drawings, which come after the game’s own file (D-282)', () => {
  it('show in the start card what calls each helper, in the pictures’ order, in both languages', async () => {
    const { HelperCards } = await laterComes;
    const { rerender } = render(<HelperCards locale="ro" go="Atinge de două ori." />);
    const names = () => screen.getAllByRole('img').map((e) => e.getAttribute('aria-label')!);
    expect(names().map((n) => /ariciul|veverița|albina|borcanul mare|borcanul|stupul/.exec(n)![0])).toEqual(['ariciul', 'veverița', 'albina', 'borcanul', 'borcanul mare', 'stupul']);
    expect(screen.getByText(/Atinge de două ori\. Schimbă între ele/)).toBeInTheDocument();
    rerender(<HelperCards locale="en" />);
    expect(names().map((n) => /hedgehog|squirrel|bee|big jar|jar|hive/.exec(n)![0])).toEqual(['hedgehog', 'squirrel', 'bee', 'jar', 'big jar', 'hive']);
    expect(screen.queryByText(/Swap two helpers/)).toBeNull();
    // a level shows those it knows, and speaks of two together once there are some to join
    rerender(<HelperCards locale="en" go="Tap twice." known={1} />);
    expect(names()).toEqual(['Four across: the hedgehog picks the row']);
    expect(screen.queryByText(/Swap two helpers/)).toBeNull();
    rerender(<HelperCards locale="en" go="Tap twice." known={4} />);
    expect(names()).toHaveLength(5);
    expect(screen.getByText(/Swap two helpers/)).toBeInTheDocument();
  });

  it('on the level that brings a helper, that one alone, marked for the first, short start card', async () => {
    const { HelperLesson } = await laterComes;
    const lessons = LEVELS.flatMap((l) => l.lesson ?? []);
    expect(lessons).toEqual([ROW, BEE, COL, JAR, HIVE]);
    for (const [n, who] of [/ariciul/, /albina/, /veverița/, /borcanul/, /stupul/].entries()) {
      const { container, unmount } = render(<HelperLesson locale="ro" helper={lessons[n]!} />);
      expect(screen.getAllByRole('img')).toHaveLength(1);
      expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(who);
      // (a child of the card's column itself, and nothing in it to press: screens/Play/first.css)
      expect(container.firstElementChild).toHaveAttribute('data-lesson');
      expect(container.querySelector('button, a, input')).toBeNull();
      unmount();
    }
  });

  it('are not waited for: until they come a helper stands there as a golden star, and the crate plays on', async () => {
    vi.resetModules();
    vi.doMock('./come', () => ({ later: null, laterComes: new Promise(() => {}) }));
    const { MatchRenderer } = await import('./render/renderer');
    const calls: string[] = [];
    const ctx = new Proxy({} as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : () => { calls.push(String(k)); }), set: (t, k, v) => { t[k] = v; return true; } });
    const r = new MatchRenderer({ width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement, readPalette(document.body));
    r.resize(390, 600, 1);
    const s = createGame(configFromLevel(levelById('u1-2')!));
    r.draw(s, 1, 0);
    const plain = calls.length;
    calls.length = 0;
    s.special[8] = ROW; s.kind[9] = BEE;
    expect(() => r.draw(s, 1, 16)).not.toThrow();
    expect(calls.length).toBeGreaterThan(plain);
    vi.doUnmock('./come');
  });
});
