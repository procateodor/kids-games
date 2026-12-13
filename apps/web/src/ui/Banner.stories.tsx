import type { Meta, StoryObj } from '@storybook/react-vite';
import { Banner } from './Banner';

const meta: Meta = { title: 'Library/Banner' };
export default meta;

/** The four tones: calm notes (info, warning) on the child screens; news (success) and failures (error) on the adult pages. */
export const Tones: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 640 }}>
      <Banner>Acest browser nu păstrează progresul. Jocurile merg normal.</Banner>
      <Banner tone="warning">Nu mai e loc pe dispozitiv. Progresul nu a putut fi salvat.</Banner>
      <Banner tone="success">Modificările au fost salvate.</Banner>
      <Banner tone="error">Adresa de e-mail sau parola nu sunt corecte.</Banner>
    </div>
  ),
};

/** Inside a line of text (`as="span"`): a failure next to the control that caused it. */
export const InLine: StoryObj = {
  render: () => (
    <p style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, maxWidth: 640, margin: 0 }}>
      <span>a***@example.test</span>
      <Banner as="span" tone="error">Ceva nu a mers. Încearcă din nou.</Banner>
    </p>
  ),
};
