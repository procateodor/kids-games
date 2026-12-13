import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button';
import { TextField } from './TextField';
import { PillField } from './PillField';

const meta: Meta = { title: 'Library/TextField' };
export default meta;

/** The adults' boxed field: a visible label, a helper, an error. */
export const Box: StoryObj = {
  render: function Render() {
    const [name, setName] = useState('');
    const [mail, setMail] = useState('ana@');
    return (
      <div style={{ display: 'grid', gap: 24, maxWidth: 420 }}>
        <TextField label="Numele clasei" helper="Nu scrie nume de copii." value={name} onChange={setName} maxLength={30} />
        <TextField label="Adresa de e-mail" type="email" value={mail} onChange={setMail} error="Scrieți o adresă de e-mail întreagă." />
      </div>
    );
  },
};

/** The landing's sign-up pill: the icon in a disc, the field and the submit button in one pill; the label is visually hidden. */
export const Pill: StoryObj = {
  render: function Render() {
    const [a, setA] = useState('');
    const [b, setB] = useState('ana@');
    const submit = (label: string) => <Button type="submit" size="sm" variant="secondary" iconEnd="next" style={{ minHeight: 48, borderRadius: 999 }}>{label}</Button>;
    return (
      <div style={{ display: 'grid', gap: 32, maxWidth: 560 }}>
        <form noValidate onSubmit={(e) => e.preventDefault()}>
          <PillField type="email" autoComplete="email" label="Adresa de e-mail" labelHidden placeholder="adresa@exemplu.ro"
            startIcon="info" value={a} onChange={setA} end={submit('Anunțați-mă')} />
        </form>
        <form noValidate onSubmit={(e) => e.preventDefault()}>
          <PillField type="email" autoComplete="email" label="Adresa de e-mail (cu eroare)" labelHidden placeholder="adresa@exemplu.ro"
            startIcon="info" value={b} onChange={setB} error="Scrieți o adresă de e-mail întreagă." end={submit('Trimite')} />
        </form>
      </div>
    );
  },
};
