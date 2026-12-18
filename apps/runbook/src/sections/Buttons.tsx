import { ArrowRight, Check, ChevronLeft, Heart, Plus, Settings, Sparkles, Trash2, Volume2 } from 'lucide-react';
import { Button } from '@poiana/ui';
import { Cell, Demo, Section } from '../kit';

const VARIANTS = ['primary', 'secondary', 'danger', 'super', 'gold', 'streak', 'neutral', 'quiet', 'ghost'] as const;

export function Buttons() {
  return (
    <Section id="buttons" title="Buttons"
      description="Chunky 3D keys: the face sits on a darker edge and sinks onto it when pressed. One primary action per screen; neutral for the rest; ghost and link inside text and toolbars.">
      <Demo label="Variants × states" note="Hover lightens the face (on a mouse); pressed is shown with data-pressed; disabled never moves." className="grid gap-4 overflow-x-auto" stage="grid">
        <div className="grid min-w-[640px] grid-cols-[110px_repeat(4,minmax(0,1fr))] items-center gap-4">
          <span />
          {['Default', 'Pressed', 'Disabled', 'Loading'].map((h) => <span key={h} className="text-caption font-extrabold uppercase tracking-[0.08em] text-subtle">{h}</span>)}
          {VARIANTS.map((v) => (
            <div key={v} className="contents">
              <span className="text-small font-extrabold capitalize text-heading">{v}</span>
              <span><Button variant={v}>Continue</Button></span>
              <span><Button variant={v} data-pressed="true">Continue</Button></span>
              <span><Button variant={v} disabled>Continue</Button></span>
              <span><Button variant={v} loading>Saving</Button></span>
            </div>
          ))}
        </div>
      </Demo>
      <Demo label="Sizes">
        <Cell label="sm"><Button size="sm">Start</Button></Cell>
        <Cell label="md"><Button size="md">Start</Button></Cell>
        <Cell label="lg"><Button size="lg">Start</Button></Cell>
      </Demo>
      <Demo label="With icons">
        <Cell label="leading"><Button variant="secondary" leading={<Plus aria-hidden />}>Add a child</Button></Cell>
        <Cell label="trailing"><Button trailing={<ArrowRight aria-hidden />}>Continue</Button></Cell>
        <Cell label="both"><Button variant="super" leading={<Sparkles aria-hidden />} trailing={<ArrowRight aria-hidden />}>Bonus round</Button></Cell>
        <Cell label="neutral + icon"><Button variant="neutral" leading={<Volume2 aria-hidden />}>Listen</Button></Cell>
        <Cell label="danger + icon"><Button variant="danger" leading={<Trash2 aria-hidden />}>Delete</Button></Cell>
      </Demo>
      <Demo label="Icon only" note="Always with an aria-label.">
        <Cell label="icon-sm"><Button size="icon-sm" variant="neutral" aria-label="Back"><ChevronLeft aria-hidden /></Button></Cell>
        <Cell label="icon"><Button size="icon" variant="secondary" aria-label="Listen again"><Volume2 aria-hidden /></Button></Cell>
        <Cell label="icon-lg"><Button size="icon-lg" aria-label="Done"><Check aria-hidden /></Button></Cell>
        <Cell label="streak"><Button size="icon" variant="streak" aria-label="Favourite"><Heart aria-hidden /></Button></Cell>
        <Cell label="quiet"><Button size="icon" variant="quiet" aria-label="Settings"><Settings aria-hidden /></Button></Cell>
        <Cell label="disabled"><Button size="icon" variant="secondary" disabled aria-label="Listen again"><Volume2 aria-hidden /></Button></Cell>
      </Demo>
      <Demo label="Block and link" className="grid max-w-md gap-4">
        <Button block size="lg">Check</Button>
        <Button block variant="neutral">Skip for now</Button>
        <p className="text-body">Text with an inline <Button variant="link">link button</Button> in it.</p>
        <Button asChild variant="secondary"><a href="#buttons">A link styled as a button</a></Button>
      </Demo>
    </Section>
  );
}
