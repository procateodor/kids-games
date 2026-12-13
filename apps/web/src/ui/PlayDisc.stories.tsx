import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlayDisc, PlayDiscButton } from './PlayDisc';

/** The round „play” (D-098, D-104): decorative on a tile or window that is the action; a button where it is the action. */
const meta: Meta = { title: 'Library/PlayDisc' };
export default meta;

const row = { display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' } as const;

/** `md` (every game tile) and `lg` (the game page's window), decorative. */
export const Disc: StoryObj = {
  render: () => <div style={row}><PlayDisc /><PlayDisc size="lg" /></div>,
};

/** The disc as its own button (the library's „Continuă”): the same sizes; a press sinks it onto its edge. */
export const Button: StoryObj = {
  render: () => (
    <div style={row}>
      <PlayDiscButton aria-label="Continuă Drumul lui Țup, nivelul 3" onClick={() => {}} />
      <PlayDiscButton size="lg" aria-label="Continuă Mărgelele lui Martinel, nivelul 5" onClick={() => {}} />
    </div>
  ),
};
