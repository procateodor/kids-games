import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Card } from './Card';
import { Chip, FilterChip } from './Chip';
import { ProgressBar, ProgressDots } from './Progress';
import { Switch } from './Switch';
import { SegmentedControl } from './SegmentedControl';
import { Slider } from './Slider';
import { Tabs } from './Tabs';
import { Disclosure } from './Disclosure';
import { EmptyState } from './EmptyState';
import { Banner } from './Banner';
import { Loader } from './Loader';
import { ErrorPanel } from './ErrorPanel';
import { Button } from './Button';
import { TextField } from './forms/TextField';
import { ICON_NAMES } from './icons/paths';
import { Icon } from './icons/Icon';

const meta: Meta = { title: 'Primitives/All' };
export default meta;

export const Chips: StoryObj = {
  render: function Render() {
    const [sel, setSel] = useState(true);
    return (
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Chip>3–6 ani</Chip><Chip tone="brand">MEM · CP · 2.1</Chip><Chip tone="success">potrivire directă</Chip>
        <Chip tone="warning">propunere</Chip><Chip tone="retry">Început</Chip><Chip tone="info">Info</Chip>
        <FilterChip selected={sel} onToggle={setSel}>7–10 ani</FilterChip>
        <FilterChip selected={false} onToggle={() => {}}>3–6 ani</FilterChip>
      </div>
    );
  },
};

export const Cards: StoryObj = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <Card style={{ width: 300 }}><h2 style={{ font: 'var(--type-h2)' }}>Drumul lui Țup</h2><p>Sus, jos, stânga, dreapta.</p></Card>
      <Card surface="warm" interactive style={{ width: 300 }}><h2 style={{ font: 'var(--type-h2)' }}>Cald, interactiv</h2></Card>
    </div>
  ),
};

export const Progress: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 400 }}>
      <ProgressDots total={15} done={[1, 2, 3, 4]} current={5} label="Nivelul 5 din 15, 4 rezolvate" />
      <ProgressBar value={5} max={15} label="5 din 15 rezolvate" />
      <ProgressBar value={4} max={8} label="4 din 8" segments />
    </div>
  ),
};

export const Controls: StoryObj = {
  render: function Render() {
    const [on, setOn] = useState(false);
    const [speed, setSpeed] = useState<'normal' | 'slow'>('normal');
    const [vol, setVol] = useState(80);
    const [tab, setTab] = useState(0);
    const [name, setName] = useState('Clasa mea');
    return (
      <div style={{ display: 'grid', gap: 16, maxWidth: 480 }}>
        <Switch checked={on} onChange={setOn} label="Mod clasă" helper="Butoane mai mari, ecran complet, indicii doar la cererea ta." />
        <SegmentedControl label="Viteza animațiilor" value={speed} onChange={setSpeed} options={[{ value: 'normal', label: 'Normal' }, { value: 'slow', label: 'Lent' }]} />
        <Slider label="Volum efecte" value={vol} onChange={setVol} />
        <Tabs label="Grupe" idPrefix="s" value={tab} onChange={setTab} tabs={[{ value: 0, label: 'Pas cu pas · 3–6 ani' }, { value: 1, label: 'Fac un plan · 7–10 ani' }]} />
        <TextField label="Numele clasei" helper="Nu scrie nume de copii." value={name} onChange={setName} maxLength={30} />
        <Disclosure summary="Vezi toate nivelurile și obiectivele"><p>Conținut.</p></Disclosure>
      </div>
    );
  },
};

export const States: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Banner>Acest browser nu păstrează progresul. Jocurile merg normal.</Banner>
      <Banner tone="warning">Nu mai e loc pe dispozitiv. Progresul nu a putut fi salvat.</Banner>
      <EmptyState text="Niciun joc nu se potrivește cu filtrele alese." action={<Button>Șterge filtrele</Button>} />
      <ErrorPanel message="Hopa, ceva n-a mers." actions={[{ label: 'Reîncarcă pagina', onAction: () => {}, primary: true }, { label: 'Înapoi la jocuri', onAction: () => {} }]} />
      <Loader text="Se încarcă poiana…" delayMs={0} />
    </div>
  ),
};

export const Icons: StoryObj = {
  render: () => (
    <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 16, listStyle: 'none', padding: 0 }}>
      {ICON_NAMES.map((n) => <li key={n} style={{ display: 'grid', justifyItems: 'center', gap: 4, font: 'var(--type-small)' }}><Icon name={n} size={36} /><code>{n}</code></li>)}
    </ul>
  ),
};
