import { useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import {
  Alert, Badge, Button, Checkbox, PathNode, ProgressBar, SegmentedControl, SegmentedControlItem,
  StatPill, Switch, THEMES,
} from '@poiana/ui';
import { Section, Swatches } from '../kit';

/** One theme rendered in place: `data-brand` on a wrapper re-themes everything inside it. */
function ThemePreview({ id, name, blurb, swatches }: (typeof THEMES)[number]) {
  const [level, setLevel] = useState('mediu');
  return (
    <div data-brand={id} className="grid gap-5 rounded-3xl slab-border bg-background bg-(image:--pattern) bg-size-(--pattern-size) p-5 text-foreground sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-h2 text-heading">{name}</h3>
          <p className="text-small text-muted-foreground">{blurb}</p>
        </div>
        <Swatches colors={swatches} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button>Continuă</Button>
        <Button variant="secondary" leading={<Sparkles aria-hidden />}>Indiciu</Button>
        <Button variant="neutral">Înapoi</Button>
      </div>
      <SegmentedControl value={level} onValueChange={setLevel} aria-label="Nivel" block>
        <SegmentedControlItem value="usor">Ușor</SegmentedControlItem>
        <SegmentedControlItem value="mediu">Mediu</SegmentedControlItem>
        <SegmentedControlItem value="greu">Greu</SegmentedControlItem>
      </SegmentedControl>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Checkbox defaultChecked label="Sunete" />
        <Switch defaultChecked label="Muzică" />
        <a href={`#themes`} className="text-small font-extrabold text-link underline-offset-4 hover:underline">Un link</a>
      </div>
      <ProgressBar value={7} max={10} label="Lecția de azi" valueLabel />
      {/* room above for the START bubble of the current node */}
      <div className="mt-8 flex flex-wrap items-end gap-6">
        <PathNode kind="lesson" state="completed" label="Nivelul 1" />
        <PathNode kind="lesson" state="current" label="Nivelul 2" progress={0.4} />
        <PathNode kind="lesson" state="locked" label="Nivelul 3" />
        <div className="grid gap-2">
          <StatPill kind="streak" value={4} size="sm" />
          <StatPill kind="hearts" value={3} size="sm" />
        </div>
      </div>
      <Alert tone="success" title="Bravo!">Ai terminat lecția.</Alert>
      <div className="flex flex-wrap gap-2">
        <Badge variant="primary">Nou</Badge>
        <Badge variant="info">Info</Badge>
        <Badge variant="success"><Heart aria-hidden className="size-3.5" />Corect</Badge>
      </div>
    </div>
  );
}

export function Themes() {
  return (
    <Section id="themes" title="Themes"
      description="Brand themes sit on top of light and dark, each a small world with its own main colour, selection colour, display font, corners, press depth and page backdrop: Poiana (the default meadow), Marea (the sea, Quicksand), Cosmos (space, violet and cyan, Fredoka, starry nights), Caiet (ink on ruled paper, handwritten Kalam, chalkboard nights) and Bomboane (the sweet shop, bubblegum pink, Baloo 2, sprinkles, chocolate nights). Every component follows; green still means correct, and rewards, danger and the cast keep their colours. Pick one in the header, or set data-brand on any element, as below.">
      <div className="grid gap-6 lg:grid-cols-2">
        {THEMES.map((t) => <ThemePreview key={t.id} {...t} />)}
      </div>
    </Section>
  );
}
