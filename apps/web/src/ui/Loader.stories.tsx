import type { Meta, StoryObj } from '@storybook/react-vite';
import { Loader } from './Loader';
import { MascotHead } from './scenery/MascotHead';

const meta: Meta = { title: 'Library/Loader' };
export default meta;

/** On a page: the hopping friend, three dots, the words in a white pill. */
export const Paper: StoryObj = { render: () => <Loader text="Se încarcă poiana…" art={<MascotHead who="tup" size={120} />} delayMs={0} /> };

/** Over a scene (Play): the friend over a frosted pill; the story paints a sky behind it. */
export const Glass: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: 360, borderRadius: 24, background: 'linear-gradient(180deg, var(--scene-sky-1), var(--scene-sky-3))' }}>
      <Loader variant="glass" text="Se pregătește nivelul…" art={<MascotHead who="martinel" size={120} />} delayMs={0} />
    </div>
  ),
};
