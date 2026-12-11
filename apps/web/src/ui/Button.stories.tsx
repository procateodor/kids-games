import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, IconButton } from './Button';

const meta: Meta<typeof Button> = { title: 'Primitives/Button', component: Button };
export default meta;

export const Variants: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {(['lg', 'md', 'sm'] as const).map((size) => (
        <div key={size} style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'end' }}>
          <Button size={size} icon="play">Pornește</Button>
          <Button size={size} variant="secondary" icon="hint">Indiciu</Button>
          <Button size={size} variant="quiet" icon="restart">Din nou</Button>
          <Button size={size} variant="destructive">Șterge progresul</Button>
          <Button size={size} variant="success" icon="play">Pornește</Button>
          <Button size={size} disabled>Dezactivat</Button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 16 }}>
        <IconButton icon="settings" aria-label="Setări" size="lg" />
        <IconButton icon="sound-on" aria-label="Oprește sunetul" />
        <IconButton icon="hint" aria-label="Indiciu" variant="secondary" />
      </div>
    </div>
  ),
};
