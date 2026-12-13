import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { ButtonLink } from './Button';
import { TextLink } from './TextLink';
import { Tabs } from './Tabs';
import { Panel } from './Panel';
import { Tag, TagList } from './Tag';
import { SlabTile, slabCover } from './SlabTile';
import { Button } from './Button';

const meta: Meta = { title: 'Library/Core', decorators: [(Story) => <MemoryRouter><Story /></MemoryRouter>] };
export default meta;

const row = { display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' } as const;

/** A router link drawn as a Button: every variant, with icons before and after the words. */
export const ButtonLinks: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={row}>
        <ButtonLink to="/jocuri/" variant="primary" icon="play">Joacă</ButtonLink>
        <ButtonLink to="/jocuri/" variant="secondary" iconEnd="next">Vezi toate jocurile</ButtonLink>
        <ButtonLink to="/jocuri/" variant="quiet" icon="back">Înapoi</ButtonLink>
        <ButtonLink to="/jocuri/" variant="sun" icon="play">Intră în poiană</ButtonLink>
      </div>
      <div style={row}>
        <ButtonLink to="/jocuri/" size="lg">Mare</ButtonLink>
        <ButtonLink to="/jocuri/" size="md">Mediu</ButtonLink>
        <ButtonLink to="/jocuri/" size="sm">Mic</ButtonLink>
      </div>
    </div>
  ),
};

/** Text links: a router link and a plain anchor. */
export const TextLinks: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 4 }}>
      <TextLink to="/cont/">Contul meu</TextLink>
      <TextLink href="#date">Descarcă datele</TextLink>
    </div>
  ),
};

/** Tabs on paper and on a sky (glass), with detail lines. */
export const TabSets: StoryObj = {
  render: function Render() {
    const [a, setA] = useState(0);
    const [b, setB] = useState(1);
    const items = [{ label: 'Cei mici', detail: '3–6 ani · 7 niveluri' }, { label: 'Cei mari', detail: '7–10 ani · 8 niveluri' }];
    return (
      <div style={{ display: 'grid', gap: 24 }}>
        <div>
          <Tabs material="paper" value={a} onChange={setA} items={items} label="Grupe de vârstă" idPrefix="paper" panelId="paper-panel" />
          <div id="paper-panel" role="tabpanel" aria-labelledby={`paper-tab-${a}`} style={{ padding: 12 }}>{items[a]!.label}</div>
        </div>
        <div style={{ padding: 24, borderRadius: 24, background: 'linear-gradient(180deg, var(--violet-600), var(--sky-400))' }}>
          <Tabs value={b} onChange={setB} items={items} label="Grupe de vârstă pe cer" idPrefix="glass" panelId="glass-panel" />
          <div id="glass-panel" role="tabpanel" aria-labelledby={`glass-tab-${b}`} style={{ padding: 12, color: 'var(--scene-text)' }}>{items[b]!.label}</div>
        </div>
      </div>
    );
  },
};

/** Titled sections of the adult pages, plain and for destructive actions. */
export const Panels: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 560 }}>
      <Panel title="Numele afișat" actions={<Button size="sm" variant="secondary">Editează</Button>}><p style={{ margin: 0 }}>Ion Test</p></Panel>
      <Panel title="Șterge contul" tone="danger"><p style={{ margin: 0 }}>Contul și clasele lui se șterg definitiv.</p></Panel>
    </div>
  ),
};

/** Tags: every tone, soft and solid, and a row of facts. */
export const Tags: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {(['neutral', 'new', 'brand', 'info', 'success', 'warning', 'retry', 'sun'] as const).map((tone) => <Tag key={tone} tone={tone}>{tone}</Tag>)}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Tag tone="new" variant="solid">Nou</Tag><Tag tone="neutral" variant="solid">Nivelul 3</Tag><Tag tone="success" icon="check">Rezolvat</Tag>
      </div>
      <TagList items={['3–6 ani', '7–10 ani', '15 niveluri']} label="Despre joc" />
    </div>
  ),
};

/** The game tile of the landing and the library: title row beside the play disc, facts and progress below. */
export const GameTiles: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 340px))', gap: 24 }}>
      {[0, 1].map((i) => (
        <SlabTile key={i} index={i} face={i ? '--sky-200' : '--grass-300'} edge={i ? '--water-600' : '--grass-700'}
          scene={<div style={{ position: 'absolute', inset: 0, background: i ? 'var(--sky-100)' : 'var(--sun-100)' }} />}
          action={<button type="button" className={slabCover} aria-label={i ? 'Pornește Balanța lui Martinel' : 'Pornește Drumul lui Țup'} />}
          rows={<TagList items={['3–6 ani', '15 niveluri']} />}>
          <h3 style={{ font: 'var(--type-h3)', margin: 0 }}>{i ? 'Balanța lui Martinel' : 'Drumul lui Țup'}</h3>
          <p style={{ font: 'var(--type-small)', margin: '4px 0 0' }}>{i ? 'Pune, ia și potrivește.' : 'Sus, jos, stânga, dreapta.'}</p>
        </SlabTile>
      ))}
    </div>
  ),
};
