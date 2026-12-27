import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Chip } from './Chip';
import { ChipButton, FilterChip } from './FilterChip';

/** Chips (D-102, D-105): tinted labels, the paper filter chip and chip button, the chosen filter as the violet chip. */
const meta: Meta = { title: 'Library/Chip' };
export default meta;

const row = { display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' } as const;

/** Every tone of a label chip; `glass` on painted scenery. */
export const Tones: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={row}>
        <Chip>3–6 ani</Chip>
        <Chip tone="brand">Matematică</Chip>
        <Chip tone="success" icon="check">Rezolvat</Chip>
        <Chip tone="retry">Reîncercări</Chip>
        <Chip tone="warning">Atenție</Chip>
        <Chip tone="info">Nou</Chip>
      </div>
      <div data-on-scene="" style={{ ...row, padding: 24, borderRadius: 24, background: 'linear-gradient(165deg, var(--surface-band-a), var(--surface-band-b))' }}>
        <Chip tone="glass">6/15</Chip>
      </div>
    </div>
  ),
};

/** A filter strip on paper: a chip button, the chosen filters as violet chips with a remove button, a clear button. */
export const Filters: StoryObj = {
  render: function Render() {
    const [chosen, setChosen] = useState(['Clasa I', 'Matematică']);
    const [sheet, setSheet] = useState<string[]>(['Clasa I']);
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={row}>
          <ChipButton icon="filter">Mai multe filtre ({chosen.length})</ChipButton>
          {chosen.map((c) => <Chip key={c} tone="selected" onRemove={() => setChosen(chosen.filter((x) => x !== c))} removeLabel={`Scoate filtrul ${c}`}>{c}</Chip>)}
          <ChipButton icon="close" onClick={() => setChosen([])}>Șterge filtrele</ChipButton>
        </div>
        <div style={row} role="group" aria-label="Clasa">
          {['Clasa pregătitoare', 'Clasa I', 'Clasa a II-a'].map((c) => (
            <FilterChip key={c} selected={sheet.includes(c)} onToggle={(on) => setSheet(on ? [...sheet, c] : sheet.filter((x) => x !== c))}>{c}</FilterChip>
          ))}
          <ChipButton icon="search">Alege competența</ChipButton>
        </div>
      </div>
    );
  },
};
