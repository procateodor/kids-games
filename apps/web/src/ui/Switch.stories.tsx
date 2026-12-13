import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Switch } from './Switch';

const meta: Meta = { title: 'Library/Switch' };
export default meta;

/** A settings row: the whole row is the hit area; a helper line under the label. */
export const Row: StoryObj = {
  render: function Render() {
    const [a, setA] = useState(true);
    const [b, setB] = useState(false);
    return (
      <div style={{ display: 'grid', maxWidth: 420 }}>
        <Switch label="Sunet" helper="Efectele jocului." checked={a} onChange={setA} />
        <Switch label="Mod clasă" icon="teacher" checked={b} onChange={setB} />
        <Switch label="Voce" helper="Nu există încă voce pentru această limbă." checked={false} disabled onChange={() => {}} />
      </div>
    );
  },
};

/** Inline: the words beside the track; `labelHidden` keeps only the track, the words its name. */
export const Inline: StoryObj = {
  render: function Render() {
    const [on, setOn] = useState(false);
    return (
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <Switch inline label="Mod clasă" checked={on} onChange={setOn} />
        <Switch inline icon="teacher" labelHidden label="Mod clasă, compact" checked={on} onChange={setOn} />
      </div>
    );
  },
};
