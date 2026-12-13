import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { SettingsSection, InfoList, SettingsNote } from './SettingsSection';
import { ButtonRow } from './ButtonRow';
import { Button } from './Button';
import { Switch } from './Switch';
import { SegmentedControl } from './SegmentedControl';
import { Tag } from './Tag';

const meta: Meta = { title: 'Library/Settings' };
export default meta;

/** A settings group: a heading, one card of rows divided by hairlines, the choices as the grouped inset track. */
export const Section: StoryObj = {
  render: function Render() {
    const [on, setOn] = useState(true);
    const [hints, setHints] = useState<'auto' | 'on' | 'off'>('auto');
    return (
      <div style={{ display: 'grid', gap: 24, maxWidth: 420 }}>
        <SettingsSection id="s-help" icon="hint" title="Ajutor și mișcare" footer="Se aplică pe acest dispozitiv.">
          <Switch label="Sunet" helper="Nu se aude? Verificați volumul dispozitivului." checked={on} onChange={setOn} />
          <SegmentedControl showLabel material="inset" label="Indicii automate" value={hints} onChange={setHints}
            options={[{ value: 'auto', label: 'Automat' }, { value: 'on', label: 'Pornite' }, { value: 'off', label: 'Oprite' }]} />
        </SettingsSection>
        <SettingsSection id="s-about" icon="info" title="Despre">
          <InfoList items={[{ label: 'Versiune', value: '2026-12-13' }, { label: 'Offline', value: <Tag tone="success" size="sm" icon="check">Disponibil offline</Tag> }]} />
          <SettingsNote>Progresul rămâne pe acest dispozitiv.</SettingsNote>
        </SettingsSection>
        <div style={{ display: 'grid', gap: 12 }}>
          <Button variant="quiet" fullWidth icon="lock" iconEnd="next">Pentru adulți</Button>
          <Button variant="destructive" fullWidth icon="trash">Șterge progresul</Button>
        </div>
      </div>
    );
  },
};

/** Buttons in one row: the longest label gets the widest button, and wraps inside it before the row overflows. */
export const Row: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 420 }}>
      <ButtonRow align="stretch">
        <Button variant="quiet" size="sm">Nu</Button>
        <Button variant="quiet" size="sm">Poate</Button>
        <Button size="sm">Da, șterge tot progresul clasei</Button>
      </ButtonRow>
      <ButtonRow align="end"><Button variant="quiet">Renunță</Button><Button variant="destructive">Șterge</Button></ButtonRow>
    </div>
  ),
};
