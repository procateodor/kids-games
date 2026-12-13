import type { Meta, StoryObj } from '@storybook/react-vite';
import { IconTile } from './IconTile';

const meta: Meta = { title: 'Library/IconTile' };
export default meta;

/** Alone: the tile of a settings group's heading, in every tone. */
export const Tones: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {(['neutral', 'info', 'success', 'brand', 'retry'] as const).map((tone) => (
        <h3 key={tone} style={{ display: 'flex', alignItems: 'center', gap: 12, margin: 0, font: 'var(--type-h3)' }}>
          <IconTile icon="teacher" tone={tone} size="sm" />{tone}
        </h3>
      ))}
    </div>
  ),
};

/** With a label and a value: the teacher's report stat tiles. */
export const Stats: StoryObj = {
  render: () => (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
      <IconTile as="li" icon="levels" tone="info" label="Jocuri încercate" value="2" />
      <IconTile as="li" icon="sticker" tone="success" label="Niveluri" value="3 din 15" sub="3 abțibilduri" />
      <IconTile as="li" icon="update" tone="brand" label="Timp de joc" value="45 min" />
      <IconTile as="li" icon="check" tone="retry" label="Ultima activitate" value="12 dec." />
    </ul>
  ),
};
