import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkipLink } from './SkipLink';

const meta: Meta = { title: 'Library/SkipLink' };
export default meta;

/** Hidden until it takes focus (press Tab in the story): then a pill at the top left; it moves focus to the headline. */
export const Default: StoryObj = {
  render: () => (
    <div style={{ position: 'relative', minHeight: 200, paddingTop: 72 }}>
      <SkipLink target="story-skip-title">Sari la conținut</SkipLink>
      <h1 id="story-skip-title" style={{ margin: 0, font: 'var(--type-h1)', color: 'var(--text-primary)' }}>Bun venit în Poiana!</h1>
    </div>
  ),
};
