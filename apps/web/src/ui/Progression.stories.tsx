import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Sticker } from './Sticker';
import { StickerSlot } from './StickerSlot';
import { ProgressSummary } from './ProgressSummary';
import { TroubleList } from './TroubleList';
import { LevelNode } from './LevelNode';
import { LockBadge } from './LockBadge';
import { LockedLevelSheet } from '@/engine-kit/LockedLevelSheet';
import { BACKGROUNDS } from './stickers';

const meta: Meta = { title: 'Progression/All' };
export default meta;

const NAV = ['carrot', 'burrow', 'rock', 'bush', 'butterfly'];
const BAL = ['apple', 'number-block', 'scale', 'sack', 'bear-paw'];

/** All 30 stickers: each game's 15 motif and background combinations, and the fallback (doc 03 §10). */
export const Stickers: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {[NAV, BAL].map((motifs, g) => (
        <div key={g} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 120px)', gap: 16 }}>
          {Object.keys(BACKGROUNDS).flatMap((bg) => motifs.map((m) => <Sticker key={`${m}/${bg}`} id={`${m}/${bg}`} size={120} label={`${m}/${bg}`} />))}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}><Sticker id="unknown/sun" size={120} label="unknown" /><Sticker id="carrot/sun" size={56} label="small" /></div>
    </div>
  ),
};

export const Slots: StoryObj = {
  render: function Render() {
    const [open, setOpen] = useState<string | null>('s2');
    const common = { reduced: false, dropIndex: null, onPlay: () => {}, onToggle: (id: string) => setOpen((o) => (o === id ? null : id)) };
    return (
      <ol style={{ display: 'flex', gap: 24, listStyle: 'none', padding: '0 0 120px' }}>
        <li><StickerSlot {...common} levelId="s1" order={1} title="Primul pas" sticker="carrot/sun" earned open={open === 's1'} /></li>
        <li><StickerSlot {...common} levelId="s2" order={7} title="Ocolește piatra" sticker="rock/violet" earned open={open === 's2'} /></li>
        <li><StickerSlot {...common} levelId="s3" order={9} title="Nivelul nouă" sticker="bush/mint" earned={false} open={open === 's3'} /></li>
      </ol>
    );
  },
};

export const Report: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 32 }}>
      <ProgressSummary summary={{ gamesPlayed: 2, levelsCompleted: 12, levelsTotal: 30, durationMs: 80 * 60_000, lastActivity: '2026-12-12T09:00:00.000Z' }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <LevelNode levelId="a" order={1} title="Unu" state="completed" sticker="carrot/sun" size={56} onSelect={() => {}} />
        <LevelNode levelId="b" order={2} title="Doi" state="started" size={56} onSelect={() => {}} />
        <LevelNode levelId="c" order={3} title="Trei" state="new" size={56} onSelect={() => {}} />
        <LevelNode levelId="d" order={4} title="Patru" state="completed" sticker="apple/mint" onSelect={() => {}} />
        <LevelNode levelId="e" order={5} title="Cinci" state="new" size={56} locked onSelect={() => {}} />
        <LevelNode levelId="f" order={6} title="Șase" state="new" locked onSelect={() => {}} />
      </div>
      <TroubleList onOpen={() => {}} items={[{ levelId: 'x', title: 'Drumul lui Țup · 7. Ocolește piatra', reasons: ['În medie 3 reîncercări pe încercare', 'Abandonat de 2 ori'], cue: 'De reluat: ocolirea unui obstacol' }]} />
      <TroubleList onOpen={() => {}} items={[]} />
    </div>
  ),
};

/** A locked level (doc 18 §7): a small lock and, on a tap, one sentence. Never a price, a plan or a way to buy. */
export const Locked: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 24, justifyItems: 'start' }}>
      <LockBadge size={24} nudge={0} />
      <LockedLevelSheet reason="no-plan" onBack={() => {}} onAdults={() => {}} />
      <LockedLevelSheet reason="offline" onBack={() => {}} />
    </div>
  ),
};
