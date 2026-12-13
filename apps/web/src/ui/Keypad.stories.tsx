import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Keypad } from './Keypad';

const meta: Meta = { title: 'Library/Keypad' };
export default meta;

function Typed({ disabled }: { disabled?: boolean }) {
  const [digits, setDigits] = useState('');
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'center' }}>
      <output aria-label="Răspunsul tău" style={{ font: 'var(--type-display)', fontSize: '2.25rem', minHeight: '3rem' }}>{digits || '—'}</output>
      <Keypad label="Cifre" disabled={disabled} canDelete={!!digits} canEnter={!!digits}
        onDigit={(d) => setDigits((v) => (v.length < 3 ? v + d : v))} onDelete={() => setDigits((v) => v.slice(0, -1))} onEnter={() => setDigits('')}
        deleteLabel="Șterge ultima cifră" enterLabel="Continuă" />
    </div>
  );
}

/** The adult gate's keypad: 1–9, delete, 0, continue; delete and continue wait for a digit. */
export const Default: StoryObj = { render: () => <Typed /> };

/** Every key off, as while the gate is closed for 30 seconds. */
export const Disabled: StoryObj = { render: () => <Typed disabled /> };
