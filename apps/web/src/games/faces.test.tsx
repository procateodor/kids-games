import { render } from '@testing-library/react';
import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Face } from './Face';
import { GAMES } from './registry';

const DIR = join(import.meta.dirname, 'faces');
const read = (id: string) => readFileSync(join(DIR, `${id}.svg`), 'utf8');
/** WCAG's relative luminance of a colour written as #rrggbb. */
const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);

describe('the faces on the games’ cards (D-278)', () => {
  it('there is one for every game and none left over', () => {
    expect(readdirSync(DIR).sort()).toEqual(GAMES.map((g) => `${g.id}.svg`).sort());
  });

  it.each(GAMES.map((g) => [g.id, g] as const))('%s: flat paper and nothing else, in the two colours its entry names, small enough to come at once', (id, g) => {
    const svg = read(id);
    const [ground, foot] = g.face;
    expect(svg).toMatch(/^<svg [^>]*viewBox="-200 0 600 216"/);
    // no light but the flat one, no words, nothing that runs, clashes or is fetched
    expect(svg).not.toMatch(/gradient|<(?:filter|text|style|script|image|use|a|mask|clipPath|foreignObject|animate)\b|\b(?:id|class|style|filter|on\w+)=|href|url\(/i);
    expect(gzipSync(svg).length).toBeLessThan(2560);
    // the card is painted with these before the file comes, and goes on with the foot under it: the ground is the first thing drawn
    expect(svg.match(/fill="([^"]+)"/)![1]!.toLowerCase()).toBe(ground);
    expect(svg.toLowerCase()).toContain(`fill="${foot}"`);
    // a white name on the foot
    expect(1.05 / (light(foot) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it('is a picture for the eye alone, fetched as it comes near, with its ground there before it', () => {
    const { container } = render(<Face game={GAMES[0]!} className="h-36" />);
    const img = container.querySelector('img')!;
    expect([img.getAttribute('alt'), img.getAttribute('loading'), img.getAttribute('decoding')]).toEqual(['', 'lazy', 'async']);
    expect(img.closest<HTMLElement>('[aria-hidden]')!.style.getPropertyValue('--ground')).toBe(GAMES[0]!.face[0]);
  });
});
