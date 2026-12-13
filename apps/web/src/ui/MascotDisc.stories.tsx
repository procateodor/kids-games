import type { Meta, StoryObj } from '@storybook/react-vite';
import { MascotDisc } from './MascotDisc';

const meta: Meta = { title: 'Library/MascotDisc' };
export default meta;

/** A friend's head in a tinted circle, beside the game's name (the report's cards, the album's bands). */
export const Heads: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 12, margin: 0, font: 'var(--type-h2)' }}>
        <MascotDisc who="tup" size={56} headSize={44} tint="--status-success-bg" />Drumul lui Țup
      </h2>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 12, margin: 0, font: 'var(--type-h2)' }}>
        <MascotDisc who="martinel" size={56} headSize={44} tint="--status-retry-bg" />Mărgelele lui Martinel
      </h2>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 12, margin: 0, font: 'var(--type-h2)' }}>
        <MascotDisc who="ilinca" size={60} headSize={48} />Cuvintele Ilincăi
      </h2>
    </div>
  ),
};
