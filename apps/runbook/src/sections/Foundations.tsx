import { useState } from 'react';
import { Button, Card, cn } from '@poiana/ui';
import { Cell, Demo, Section } from '../kit';

const RAMPS: Array<{ name: string; role: string; steps: Array<[string, string]> }> = [
  { name: 'brand', role: 'Main action, the app\'s own colour (follows the theme; Poiana\'s is its green)', steps: [['50', '#ecffde'], ['100', '#d7ffb8'], ['300', '#79d634'], ['500', '#58cc02'], ['600', '#58a700'], ['700', '#478700']] },
  { name: 'green', role: 'Correct, success (the same in every theme)', steps: [['50', '#ecffde'], ['100', '#d7ffb8'], ['300', '#79d634'], ['500', '#58cc02'], ['600', '#58a700'], ['700', '#478700']] },
  { name: 'blue', role: 'Secondary action, links, info', steps: [['50', '#ddf4ff'], ['100', '#c4ebff'], ['300', '#63c9f9'], ['500', '#1cb0f6'], ['600', '#1899d6'], ['700', '#1482b8']] },
  { name: 'red', role: 'Mistakes, danger', steps: [['50', '#ffdfe0'], ['200', '#ffb2b2'], ['500', '#ff4b4b'], ['600', '#ea2b2b'], ['700', '#c11f1f']] },
  { name: 'gold', role: 'Rewards, stars, chests', steps: [['200', '#fbe56d'], ['500', '#ffc800'], ['600', '#cd7900'], ['700', '#aa572a'], ['800', '#90461f']] },
  { name: 'yellow', role: 'Highlights', steps: [['300', '#ffe700'], ['500', '#ffd900'], ['600', '#f7c100'], ['700', '#e6a000']] },
  { name: 'orange', role: 'Streaks, energy', steps: [['50', '#fff0d9'], ['300', '#ffb84d'], ['500', '#ff9600'], ['600', '#e07800']] },
  { name: 'purple', role: 'Special, legendary', steps: [['50', '#f6ebff'], ['100', '#edd1ff'], ['200', '#daa0ff'], ['500', '#ce82ff'], ['600', '#a568cc'], ['700', '#8a4fb3']] },
  { name: 'pink', role: 'Hearts, warmth', steps: [['50', '#ffe3f1'], ['500', '#ff6fb5'], ['600', '#e0479b']] },
  { name: 'tiers', role: 'Bronze and silver', steps: [['bronze-500', '#e5ae7c'], ['bronze-600', '#c07f41'], ['silver-500', '#c2d1dd'], ['silver-600', '#92a8ba']] },
  { name: 'grey', role: 'Text and lines (light)', steps: [['50', '#f7f7f7'], ['100', '#e5e5e5'], ['200', '#d9d9d9'], ['400', '#afafaf'], ['500', '#777777'], ['700', '#4b4b4b'], ['900', '#3c3c3c']] },
  { name: 'night', role: 'Surfaces and text (dark)', steps: [['950', '#0c171c'], ['900', '#131f24'], ['700', '#202f36'], ['600', '#37464f'], ['400', '#52656d'], ['200', '#9fb0b8'], ['50', '#f1f7fb']] },
];
const SEMANTIC: Array<[string, string]> = [
  ['background', 'Page'], ['card', 'Card face'], ['muted', 'Quiet panel'], ['border', 'Hairlines'], ['foreground', 'Body text'],
  ['heading', 'Headings'], ['muted-foreground', 'Secondary text'], ['subtle', 'Hints'], ['link', 'Links, focus'], ['disabled', 'Disabled face'],
  ['success-soft', 'Success panel'], ['danger-soft', 'Danger panel'], ['info-soft', 'Info panel'], ['warning-soft', 'Warning panel'], ['super-soft', 'Special panel'], ['track', 'Progress track'],
];
const TYPE: Array<[string, string, string]> = [
  ['text-display font-black', 'Display', '36 / 900'], ['text-h1 font-black', 'Heading 1', '28 / 900'], ['text-h2 font-extrabold', 'Heading 2', '22 / 800'],
  ['text-h3 font-extrabold', 'Heading 3', '19 / 800'], ['text-body', 'Body text for reading', '17 / 400'], ['text-small font-semibold', 'Small text and labels', '15 / 600'],
  ['text-caption font-bold', 'Caption', '13 / 700'], ['text-button font-extrabold uppercase tracking-[0.06em]', 'Button label', '15 / 800, caps'],
];
const MOTION: Array<[string, string, string]> = [
  ['animate-pop', 'pop', 'a reward appears'], ['animate-shake', 'shake', 'a gentle „not yet”'], ['animate-wiggle', 'wiggle', 'look here'], ['animate-float', 'float', 'idle, alive'],
];

export function Foundations() {
  const [play, setPlay] = useState(0);
  return (
    <Section id="foundations" title="Foundations"
      description="The palette, the semantic tokens that switch with the theme, the rounded type scale, the radii, the 3D press every solid control shares, and the motion vocabulary.">
      <Demo label="Palette" note="Raw ramps; components use the semantic tokens below." className="grid gap-5" stage="grid">
        {RAMPS.map((r) => (
          <div key={r.name} className="grid gap-2 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center">
            <div><p className="text-small font-extrabold capitalize text-heading">{r.name}</p><p className="text-caption text-muted-foreground">{r.role}</p></div>
            <div className="flex flex-wrap gap-2">
              {r.steps.map(([step, hex]) => (
                <div key={step} className="grid w-[92px] gap-1">
                  {/* brand follows the active theme, so it paints from the live token; the others are fixed */}
                  <span className="h-12 rounded-xl border-2 border-black/5" style={{ background: r.name === 'brand' ? `var(--color-brand-${step})` : hex }} />
                  <span className="text-caption font-bold text-heading">{step}</span>
                  <span className="text-caption font-semibold uppercase text-subtle tabular-nums">{r.name === 'brand' ? 'theme' : hex}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Demo>

      <Demo label="Semantic tokens" note="These change with the theme switch above." className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8" stage="grid">
        {SEMANTIC.map(([token, role]) => (
          <div key={token} className="grid gap-1">
            <span className="h-14 rounded-xl border-2 border-border" style={{ background: `var(--${token})` }} />
            <span className="text-caption font-bold text-heading">{token}</span>
            <span className="text-caption text-muted-foreground">{role}</span>
          </div>
        ))}
      </Demo>

      <Demo label="Type scale" note="Nunito Variable: rounded and heavy at the top, roomy below." className="grid gap-4" stage="grid">
        {TYPE.map(([cls, sample, spec]) => (
          <div key={sample} className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-dashed border-border pb-3 last:border-0 last:pb-0">
            <span className={cn('text-heading', cls)}>{sample}</span>
            <span className="text-caption font-bold text-subtle">{spec}</span>
          </div>
        ))}
      </Demo>

      <div className="grid gap-8 lg:grid-cols-2">
        <Demo label="Radii" stage="muted">
          {[['sm', 'rounded-sm'], ['md', 'rounded-md'], ['lg', 'rounded-lg'], ['xl', 'rounded-xl'], ['2xl', 'rounded-2xl'], ['3xl', 'rounded-3xl'], ['full', 'rounded-full']].map(([n, c]) => (
            <Cell key={n} label={n!}><span className={cn('block size-14 bg-blue-500', c)} /></Cell>
          ))}
        </Demo>
        <Demo label="The press" note="A face over a 4 px edge; pressed, it sinks onto it; disabled is flat and still." stage="muted">
          <Cell label="rest"><Button>Check</Button></Cell>
          <Cell label="pressed"><Button data-pressed="true">Check</Button></Cell>
          <Cell label="disabled"><Button disabled>Check</Button></Cell>
          <Cell label="slab card"><Card className="grid size-24 place-items-center text-h2 font-black">A</Card></Cell>
        </Demo>
      </div>

      <Demo label="Motion" note="Springs for rewards, a soft shake for „not yet”, slow floats for idle life. All of it stops under reduced motion." stage="muted">
        {MOTION.map(([cls, name, use]) => (
          <Cell key={name} label={`${name} · ${use}`}>
            <span key={`${name}${play}`} className={cn('grid size-16 place-items-center rounded-2xl bg-card text-h2 font-black text-green-500 slab-border', cls)}>★</span>
          </Cell>
        ))}
        <Cell label="shine · progress, new things">
          <span className="relative block h-4 w-40 overflow-hidden rounded-full bg-gold-500">
            <span className="animate-shine absolute inset-y-0 w-10 rounded-full bg-white/45" />
          </span>
        </Cell>
        <Button variant="neutral" size="sm" onClick={() => setPlay((n) => n + 1)}>Play again</Button>
      </Demo>
    </Section>
  );
}
