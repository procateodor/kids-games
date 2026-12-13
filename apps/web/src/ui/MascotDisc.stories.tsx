import type { Meta, StoryObj } from '@storybook/react-vite';
import { MascotDisc } from './MascotDisc';

const meta: Meta = { title: 'Library/MascotDisc' };
export default meta;

/** A friend's head in a tinted circle, beside the game's name (the report's cards, the album's bands). */
export const Heads: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 12, margin: 0, font: 'var(--type-h2)' }}>
        <MascotDisc who="tup" size="md" tint="--status-success-bg" />Drumul lui Țup
      </h2>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 12, margin: 0, font: 'var(--type-h2)' }}>
        <MascotDisc who="martinel" size="md" tint="--status-retry-bg" />Mărgelele lui Martinel
      </h2>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 12, margin: 0, font: 'var(--type-h2)' }}>
        <MascotDisc who="ilinca" size="md" />Cuvintele Ilincăi
      </h2>
    </div>
  ),
};

/** The scale: `sm` 40, `md` 56 (a heading's friend), `lg` 72 px, grown together in classroom mode; a px size still works. */
export const Sizes: StoryObj = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <MascotDisc who="tup" size="sm" />
      <MascotDisc who="tup" size="md" />
      <MascotDisc who="tup" size="lg" />
      <MascotDisc who="martinel" size={64} tint="--status-retry-bg" />
    </div>
  ),
};
