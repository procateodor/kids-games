import type { Meta, StoryObj } from '@storybook/react-vite';
import { LevelNode } from './LevelNode';

/** One level (D-102, D-105): a stone on the game's trail and the teacher's strip (slab), a flat node on the report (paper). */
const meta: Meta = { title: 'Library/LevelNode' };
export default meta;

const row = { display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start', padding: '40px 48px 24px 24px' } as const;
const noop = () => {};

/** The scale: `sm` 56, `md` 72 (the trail), `lg` 96 px; classroom mode adds 16 px. A px number is kept for the teacher bar. */
export const Sizes: StoryObj = {
  render: () => (
    <div style={row}>
      <LevelNode levelId="s" order={1} title="Mic" state="new" size="sm" onSelect={noop} />
      <LevelNode levelId="m" order={2} title="Mediu" state="new" size="md" onSelect={noop} />
      <LevelNode levelId="l" order={3} title="Mare" state="new" size="lg" onSelect={noop} />
      <LevelNode levelId="p" order={4} title="În pixeli" state="new" size={64} onSelect={noop} />
    </div>
  ),
};

/** Slab stones in every state: new, started, solved (its sticker and a check), suggested (ring or the child's hand), locked (the gate). */
export const Slab: StoryObj = {
  render: () => (
    <div style={row} data-live="">
      <LevelNode levelId="a" order={1} title="Morcovul" state="completed" sticker="carrot/sun" size="md" onSelect={noop} />
      <LevelNode levelId="b" order={2} title="Vizuina" state="started" size="md" onSelect={noop} />
      <LevelNode levelId="c" order={3} title="Piatra" state="new" size="md" onSelect={noop} />
      <LevelNode levelId="d" order={4} title="Tufișul" state="new" size="md" suggested onSelect={noop} />
      <LevelNode levelId="e" order={5} title="Fluturele" state="new" size="md" suggested cue="hand" onSelect={noop} />
      <LevelNode levelId="f" order={6} title="Podul" state="new" size="md" locked onSelect={noop} />
      <LevelNode levelId="g" order={7} title="Râul" state="new" size="md" showTitle onSelect={noop} />
    </div>
  ),
};

/** Paper (the report's strip, which only scrolls to the level's row): flat, a hairline, no edge. */
export const Paper: StoryObj = {
  render: () => (
    <div style={row}>
      <LevelNode levelId="pa" order={1} title="Morcovul" state="completed" sticker="carrot/sun" size="sm" material="paper" onSelect={noop} />
      <LevelNode levelId="pb" order={2} title="Vizuina" state="started" size="sm" material="paper" onSelect={noop} />
      <LevelNode levelId="pc" order={3} title="Piatra" state="new" size="sm" material="paper" onSelect={noop} />
      <LevelNode levelId="pd" order={4} title="Podul" state="new" size="sm" material="paper" locked onSelect={noop} />
    </div>
  ),
};
