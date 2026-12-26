import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { placeBoot, shorten } from '../build/bootScreen';

const design = (file: string): string => readFileSync(join(import.meta.dirname, '../src/design', file), 'utf8');
const css = shorten(design('boot.css'));
const page = `<html><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width" />
    <link rel="stylesheet" crossorigin href="/assets/index-a.css">
</head><body><div id="root"></div></body></html>`;

describe('the picture of the page while it loads', () => {
  it('comes before anything the browser waits for: its rules in the head, the stylesheet below the empty root', () => {
    const out = placeBoot(page, css);
    const [head, body] = out.split('</head>') as [string, string];
    expect(head).toContain(`<style>${css}</style>`);
    expect(head).not.toContain('rel="stylesheet"');
    expect(body).toMatch(/<div id="root"><\/div>\s*<link rel="stylesheet" crossorigin href="\/assets\/index-a\.css">/);
  });
  it('is small, asks for nothing else, and cannot end its element', () => {
    expect(css.length).toBeLessThan(3200);
    expect(css).not.toMatch(/:is\([^)]*::/); // a browser drops such a rule whole
    expect(css).not.toMatch(/url\((?!"data:)|var\(--(?!boot-at)|<\/style/);
  });
  it('stands on the ground each theme has', () => {
    const ui = design('ui.css');
    const tokens = design('theme-init.js');
    for (const [ground, theme] of [['#fff', 'light'], ['#131f24', 'dark']] as const) {
      expect(css).toContain(ground);
      expect(tokens.toLowerCase()).toContain(`${theme}:'${ground === '#fff' ? '#ffffff' : ground}'`);
    }
    expect(ui).toMatch(/--background: #ffffff/);
  });
  it('leaves a page without an empty root to its author', () => expect(() => placeBoot('<html></html>', css)).toThrow(/no empty #root/));
});
