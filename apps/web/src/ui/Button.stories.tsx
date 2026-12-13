import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { Button, ButtonLink, IconButton } from './Button';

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

/** Chunky (D-106): every variant and size is the same block, a face on a thicker bottom edge it sinks onto when pressed. */
export const Chunky: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {(['lg', 'md', 'sm'] as const).map((size) => (
        <div key={size} style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'end' }}>
          <Button size={size} icon="check">Verifică</Button>
          <Button size={size} variant="secondary">Alege</Button>
          <Button size={size} variant="quiet">Renunță</Button>
          <Button size={size} variant="destructive">Șterge</Button>
          <Button size={size} variant="sun" icon="play">Joacă</Button>
          <Button size={size} disabled>Dezactivat</Button>
        </div>
      ))}
      <MemoryRouter>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'end' }}>
          <ButtonLink to="/jocuri/" variant="secondary" iconEnd="next">Vezi toate jocurile</ButtonLink>
          <ButtonLink to="/jocuri/" variant="glass" size="sm" icon="back">Jocuri</ButtonLink>
          <IconButton icon="close" aria-label="Închide" />
        </div>
      </MemoryRouter>
    </div>
  ),
};

/** The icon on either side, one size and shape for both: `icon` before the words, `iconEnd` after (a way onward). */
export const IconSides: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
      <Button variant="quiet" fullWidth icon="lock">Pentru adulți</Button>
      <Button variant="quiet" fullWidth iconEnd="next">Toate jocurile</Button>
      <Button variant="quiet" fullWidth icon="lock" iconEnd="next">Pentru adulți</Button>
      <Button variant="destructive" fullWidth icon="trash">Șterge progresul</Button>
      <Button variant="sun" size="lg" icon="play">Intră în poiană</Button>
    </div>
  ),
};
