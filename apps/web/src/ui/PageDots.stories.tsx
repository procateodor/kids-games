import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { PageDots } from './PageDots';

const meta: Meta = { title: 'Library/PageDots' };
export default meta;

const CARDS = ['Pietrele lui Țup', 'Mărgelele lui Martinel', 'Cuvintele Ilincăi'];

/** A swipe row's position: three cards, the second in view. A dot shows its card. */
export const Default: StoryObj = {
  render: function Render() {
    const [at, setAt] = useState(1);
    return (
      <div style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
        <p style={{ margin: 0 }}>{CARDS[at]}</p>
        <PageDots count={CARDS.length} value={at} onChange={setAt} label="Alege cartonașul" labelFor={(i) => CARDS[i] ?? ''} />
      </div>
    );
  },
};
