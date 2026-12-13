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

/** On painted scenery (the album's violet band): `tone="scene"`, the dots in the scene's light text. */
export const OnScene: StoryObj = {
  render: function Render() {
    const [at, setAt] = useState(0);
    return (
      <div data-on-scene="" style={{ display: 'grid', gap: 8, justifyItems: 'center', padding: 24, borderRadius: 24, color: 'var(--scene-text)',
        background: 'linear-gradient(165deg, var(--surface-band-a), var(--surface-band-b))' }}>
        <p style={{ margin: 0, fontWeight: 700 }}>Nivelurile {at * 3 + 1}–{at * 3 + 3}</p>
        <PageDots tone="scene" count={5} value={at} onChange={setAt} label="Nivelurile din Drumul lui Țup" labelFor={(i) => `Nivelurile ${i * 3 + 1}–${i * 3 + 3}`} />
      </div>
    );
  },
};
