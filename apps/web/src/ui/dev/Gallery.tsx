import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { LibraryFilters } from '@/platform/catalog/types';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { Page, Section } from '../page/Page';
import type { CapVariant } from '../scenery/SkyCap';
import { Button, IconButton } from '../Button';
import { Card } from '../Card';
import { Chip, FilterChip } from '../Chip';
import { FilterBar } from '../FilterBar';
import { SegmentedControl } from '../SegmentedControl';
import { ProgressBar, ProgressDots } from '../Progress';
import { EmptyState } from '../EmptyState';
import { ErrorPanel, type ErrorTone } from '../ErrorPanel';
import { Banner } from '../Banner';
import { Switch } from '../Switch';
import { LazyModal, LazySheet } from '../lazy';
import { showToast } from '../toastStore';
import css from './Gallery.module.css';

/*
 * Development only (DEV_TOOLS, `/_ui`): the D-102 foundations in one page, for the screen packages and for visual
 * review. Words here are not translated on purpose: the page never reaches a production build.
 */
const SCENES: CapVariant[] = ['library', 'details', 'album', 'progress', 'night'];
const TONES: ErrorTone[] = ['lost', 'broken', 'locked', 'offline'];

export function Gallery() {
  const [params, setParams] = useSearchParams();
  const scene = (params.get('scene') as CapVariant | null) ?? 'library';
  const [filters, setFilters] = useState<LibraryFilters>({ ages: [], grades: ['clasa-1'], subjects: [], competency: null });
  const [seg, setSeg] = useState('normal');
  const [on, setOn] = useState(true);
  const [modal, setModal] = useState(false);
  const [sheet, setSheet] = useState(false);
  return (
    <Page scene={scene} overline="Fundații" title="Jocuri" lead="2 jocuri · 30 de niveluri · scena „cap” cu titlul pe cer."
      actions={<><Button variant="sun" icon="play">Pornește nivelul 1</Button><Button variant="quiet" icon="filter">Filtre</Button></>}
      aside={<Card material="glass" className={css.continue}><strong>Continuă</strong><span>Drumul lui Țup · nivelul 3</span><IconButton variant="sun" size="xl" icon="play" aria-label="Continuă" /></Card>}
      decor={<span className={css.peek}><CharacterRenderer character="tup" size={120} /></span>}>
      <Section overline="Scene" title="Capetele de pagină">
        <div className={css.row}>{SCENES.map((s) => <Button key={s} variant={s === scene ? 'primary' : 'quiet'} size="sm" onClick={() => setParams({ scene: s })}>{s}</Button>)}</div>
      </Section>
      <Section overline="Filtre" title="Banda de filtre">
        <FilterBar value={filters} onChange={setFilters} available={{ grades: ['prescolar-3-5', 'prescolar-5-6', 'clasa-pregatitoare', 'clasa-1', 'clasa-2'], subjects: ['orientare-spatiala', 'numeratie', 'adunare-egalitate'], competencies: [] }} />
      </Section>
      <Section overline="Butoane" title="Butoane și materiale">
        <div className={css.row}>
          <Button>Primar</Button><Button variant="secondary">Secundar</Button><Button variant="quiet">Liniștit</Button>
          <Button variant="destructive">Șterge</Button><Button variant="sun" icon="play">Soare</Button><Button size="sm" variant="quiet">Mic</Button>
          <IconButton icon="settings" aria-label="Setări" /><IconButton variant="sun" size="xl" icon="play" aria-label="Joacă" />
        </div>
        <div className={css.cards}>
          <Card material="slab" face="--grass-400" edge="--grass-700" interactive><h3 className={css.h3}>Slab</h3><p>Alegerile principale ale copiilor.</p><ProgressBar value={4} max={15} label="4 din 15" showValue /></Card>
          <Card material="slab" face="--sky-200" edge="--water-600" interactive><h3 className={css.h3}>Slab cer</h3><p>Fața pictată, muchia de 8 px.</p><ProgressDots variant="stones" total={8} done={[1, 2, 3]} current={4} label="Nivelul 4 din 8" /></Card>
          <Card interactive><h3 className={css.h3}>Hârtie</h3><p>Pentru profesor și adulți.</p><div className={css.row}><Chip>3–6 ani</Chip><Chip tone="brand">Numerație</Chip><Chip tone="success">Rezolvat</Chip></div></Card>
        </div>
      </Section>
      <Section overline="Controale" title="Alegeri">
        <div className={css.cards}>
          <Card><SegmentedControl showLabel label="Viteza animațiilor" value={seg} onChange={setSeg} options={[{ value: 'normal', label: 'Normal' }, { value: 'slow', label: 'Lent' }, { value: 'off', label: 'Oprite' }, { value: 'auto', label: 'Automat' }]} />
            <Switch label="Mod clasă" helper="Butoane mai mari" checked={on} onChange={setOn} /></Card>
          <Card><div className={css.row}><FilterChip selected onToggle={() => {}}>Clasa I</FilterChip><FilterChip selected={false} onToggle={() => {}}>Clasa a II-a</FilterChip><Chip tone="brand" onRemove={() => {}} removeLabel="Șterge">Clasa I</Chip></div>
            <Banner>Acest browser nu păstrează progresul. Jocurile merg normal.</Banner></Card>
          <Card><div className={css.row}><Button onClick={() => setModal(true)}>Dialog</Button><Button variant="quiet" onClick={() => setSheet(true)}>Foaie</Button>
            <Button variant="quiet" onClick={() => showToast({ id: 'offline-ready', tone: 'success', text: 'Gata! Poiana merge acum și fără internet.' })}>Toast</Button>
            <Button variant="quiet" onClick={() => showToast({ tone: 'info', text: 'Este disponibilă o versiune nouă.', action: { label: 'Actualizează', onAction: () => {} }, durationMs: null })}>Toast cu acțiune</Button></div></Card>
        </div>
      </Section>
      <Section overline="Stări" title="Gol și erori">
        <EmptyState art={<CharacterRenderer character="tup" size={150} />} text="Niciun joc nu se potrivește cu filtrele alese." action={<Button>Șterge filtrele</Button>} />
        <div className={css.cards}>
          {TONES.map((tone) => <Card key={tone}><ErrorPanel tone={tone} art={tone === 'lost' ? <CharacterRenderer character="martinel" size={150} mouth="oh" /> : undefined}
            message={`Ton: ${tone}`} actions={[{ label: 'Înapoi la jocuri', onAction: () => {}, primary: true }]} /></Card>)}
        </div>
      </Section>
      <LazyModal open={modal} onClose={() => setModal(false)} title="Ești la o tablă interactivă?" overline="Mod clasă"
        footer={<><Button variant="quiet" onClick={() => setModal(false)}>Nu acum</Button><Button onClick={() => setModal(false)}>Pornește</Button></>}>
        <p>Modul clasă face butoanele mai mari.</p>
      </LazyModal>
      <LazySheet open={sheet} onClose={() => setSheet(false)} title="Filtre" side="bottom"><p>O foaie de jos, cu mâner.</p></LazySheet>
    </Page>
  );
}
