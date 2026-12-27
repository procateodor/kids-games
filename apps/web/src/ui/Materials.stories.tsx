import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { Button, IconButton } from './Button';
import { PlayDisc, PlayDiscButton } from './PlayDisc';
import { Chip } from './Chip';
import { ChipButton } from './FilterChip';
import { PillButton, PillGroup } from './Pill';
import { Card } from './Card';
import { Panel } from './Panel';
import { SegmentedControl } from './SegmentedControl';
import { Tabs } from './Tabs';

/**
 * One chunky style (D-106, ui/README.md): every control is a face on a thicker bottom edge it sinks onto when pressed,
 * white, violet when chosen, frosted over scenery; surfaces you only read are flat cards with a line.
 */
const meta: Meta = { title: 'Library/Chunky style', decorators: [(Story) => <MemoryRouter><Story /></MemoryRouter>] };
export default meta;

const h = { font: 'var(--type-h3)', margin: '0 0 12px' } as const;
const row = { display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' } as const;

export const Slab: StoryObj = {
  name: 'Buttons and discs',
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <h2 style={h}>Buttons and discs: one block, three sizes</h2>
      <div style={row}>
        <Button variant="sun" size="lg" icon="play">Intră în poiană</Button>
        <Button size="md" icon="check">Verifică</Button>
        <Button size="sm" variant="secondary">Încă o dată</Button>
        <PlayDisc />
        <PlayDisc size="lg" />
        <PlayDiscButton aria-label="Continuă Drumul lui Țup" onClick={() => {}} />
        <IconButton icon="hint" variant="secondary" aria-label="Indiciu" />
      </div>
    </div>
  ),
};

export const Glass: StoryObj = {
  name: 'Over scenery',
  render: function Render() {
    const [band, setBand] = useState(0);
    const [theme, setTheme] = useState('auto');
    return (
      <div style={{ display: 'grid', gap: 16, padding: 24, borderRadius: 24, background: 'linear-gradient(180deg, var(--violet-600), var(--sky-400))' }}>
        <h2 style={{ ...h, color: 'var(--scene-text)' }}>Over scenery: frosted blocks, the chosen one violet</h2>
        <div style={row}>
          <PillGroup label="Temă">
            {([['auto', 'auto', 'Automat'], ['light', 'sun', 'Luminos'], ['dark', 'moon', 'Întunecat']] as const).map(([v, icon, name]) => (
              <PillButton key={v} icon={icon} aria-label={name} pressed={theme === v} onClick={() => setTheme(v)} />
            ))}
          </PillGroup>
          <Tabs value={band} onChange={setBand} label="Grupe" idPrefix="mat" panelId="mat-panel"
            items={[{ label: 'Pas cu pas', detail: '3–6 ani · 8 niveluri' }, { label: 'Fac un plan', detail: '7–10 ani · 7 niveluri' }]} />
          <Button variant="glass" size="sm" icon="back">Jocuri</Button>
        </div>
        <div id="mat-panel" role="tabpanel" aria-labelledby={`mat-tab-${band}`}>
          <Card material="glass" style={{ maxWidth: 360 }}><p style={{ margin: 0 }}>Un text pe o placă de sticlă, peste desen.</p></Card>
        </div>
      </div>
    );
  },
};

export const Paper: StoryObj = {
  name: 'Choices, chips and surfaces',
  render: function Render() {
    const [age, setAge] = useState<'all' | '3-6' | '7-10'>('all');
    return (
      <div style={{ display: 'grid', gap: 16, maxWidth: 640 }}>
        <h2 style={h}>Choices and chips are blocks; surfaces you read are flat cards</h2>
        <SegmentedControl width="fit" label="Vârsta" value={age} onChange={setAge}
          options={[{ value: 'all', label: 'Toate' }, { value: '3-6', label: '3–6 ani' }, { value: '7-10', label: '7–10 ani' }]} />
        <div style={row}>
          <ChipButton icon="filter" onClick={() => {}}>Mai multe filtre</ChipButton>
          <Chip tone="selected" onRemove={() => {}} removeLabel="Scoate filtrul Clasa I">Clasa I</Chip>
        </div>
        <Card><p style={{ margin: 0 }}>O carte de hârtie pe fundalul paginii.</p></Card>
        <Panel title="Clasele mele"><p style={{ margin: 0 }}>Grupa mare · 12 încercări</p></Panel>
      </div>
    );
  },
};
