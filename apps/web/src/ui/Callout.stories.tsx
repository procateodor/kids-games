import type { Meta, StoryObj } from '@storybook/react-vite';
import { Callout } from './Callout';

const meta: Meta = { title: 'Library/Callout' };
export default meta;

/** `paper`: a note lifted off the page (a locked level's stone); `plate`: the report's soft note under a strip. */
export const Tones: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Callout>Nivelul acesta se deschide cu un adult.</Callout>
      <Callout tone="plate" live={false}>Nivelul 2 nu a fost jucat încă.</Callout>
    </div>
  ),
};
