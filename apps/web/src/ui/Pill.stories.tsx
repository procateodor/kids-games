import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { PillButton, PillGroup, PillLink, PillSwitch, type PillSize } from './Pill';

const meta: Meta = { title: 'Library/Pill' };
export default meta;

/** The pills sit over scenery in the app; the story paints a sky behind them so the frost reads as it does there. */
const Sky = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', padding: 24, borderRadius: 24,
    background: 'linear-gradient(180deg, var(--violet-600), var(--sky-400))' }}>{children}</div>
);

function Set({ size }: { size: PillSize }) {
  const [theme, setTheme] = useState('auto');
  const [lang, setLang] = useState('ro');
  const [on, setOn] = useState(false);
  return (
    <Sky>
      <PillGroup as="nav" size={size} label="Navigare principală">
        <PillLink to="/jocuri/" icon="play">Jocuri</PillLink>
        <PillLink to="/album/" icon="sticker">Album</PillLink>
        <PillLink to="/progres/" icon="star">Progres</PillLink>
      </PillGroup>
      <PillGroup size={size} label="Temă">
        {([['auto', 'auto', 'Automat'], ['light', 'sun', 'Luminos'], ['dark', 'moon', 'Întunecat']] as const).map(([v, icon, name]) => (
          <PillButton key={v} icon={icon} aria-label={name} pressed={theme === v} onClick={() => setTheme(v)} />
        ))}
      </PillGroup>
      <PillGroup size={size} label="Limbă / Language" lead="globe">
        {(['ro', 'en'] as const).map((l) => <PillButton key={l} lang={l} pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</PillButton>)}
      </PillGroup>
      <PillGroup size={size} label="Mod clasă">
        <PillSwitch icon="teacher" label="Mod clasă" checked={on} onChange={setOn} />
      </PillGroup>
      <PillGroup size={size} label="Mod clasă, compact">
        <PillSwitch icon="teacher" label="Mod clasă" checked={on} onChange={setOn} compact />
      </PillGroup>
      <PillGroup size={size} label="Setări">
        <PillButton icon="settings" aria-label="Setări" />
      </PillGroup>
    </Sky>
  );
}

/** The landing hero's size (44 px targets). */
export const Landing: StoryObj = { render: () => <MemoryRouter initialEntries={['/jocuri/']}><Set size="md" /></MemoryRouter> };
/** The app header's child size (`--tap-min`). */
export const AppHeader: StoryObj = { render: () => <MemoryRouter initialEntries={['/album/']}><Set size="lg" /></MemoryRouter> };
