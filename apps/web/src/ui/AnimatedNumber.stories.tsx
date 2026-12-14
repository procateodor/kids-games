import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { AnimatedNumber } from './AnimatedNumber';
import { ProgressBar } from './Progress';
import { Button } from './Button';

const meta: Meta = { title: 'Library/AnimatedNumber' };
export default meta;

/** A number that rolls to its new value (D-117, NumberFlow): plain text on browsers that cannot animate it, under
 *  reduced motion, and for screen readers. */
export const Rolling: StoryObj = {
  render: function Render() {
    const [n, setN] = useState(7);
    return (
      <div style={{ display: 'grid', gap: 16, maxWidth: 360 }}>
        <p style={{ font: 'var(--type-h2)', margin: 0 }}><AnimatedNumber value={n} /> niveluri</p>
        <ProgressBar value={Math.min(n, 11)} max={11} showValue label={`${Math.min(n, 11)} din 11`} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="sm" variant="secondary" onClick={() => setN((v) => Math.max(0, v - 1))}>−1</Button>
          <Button size="sm" variant="secondary" onClick={() => setN((v) => v + 1)}>+1</Button>
          <Button size="sm" variant="secondary" onClick={() => setN((v) => v + 40)}>+40</Button>
        </div>
      </div>
    );
  },
};
