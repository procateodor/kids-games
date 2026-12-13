import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { Overline, Section } from './Section';

const meta: Meta = { title: 'Library/Section' };
export default meta;

/** The page rhythm the sections read (--_sgap), as the landing and Page set it. */
const rhythm = { display: 'grid', gap: 48, '--_sgap': '32px' } as CSSProperties;
/** A painted band behind the scene tone and the glass chip (the scene's sky token: violet by day, night blue at night, white in contrast). */
const band = { padding: 32, borderRadius: 24, background: 'var(--scene-sky-1)' } as CSSProperties;

/** The overline in its tones: in the link colour, in a section's palette pair, on a band, and as the hero's glass chip. */
export const Overlines: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 24, justifyItems: 'start' }}>
      <Overline>Pentru profesori</Overline>
      <Overline ink="--violet-700" tint="--violet-100">Jocurile</Overline>
      <Overline ink="--success-ink" tint="--success-tint">Pentru adulți</Overline>
      <Overline ink="--warning-ink" tint="--sun-100">Ce exersează copiii</Overline>
      <div style={{ ...band, display: 'grid', gap: 24, justifyItems: 'start' }}>
        <Overline tone="scene">Colecția de abțibilduri</Overline>
        <Overline as="span" tone="glass" icon="star">Jocuri educative pentru copii de 3–10 ani</Overline>
      </div>
    </div>
  ),
};

/** Sections: the default head (start, h2 at the second heading size) and the landing's large centred head, on the page and on a band. */
export const Sections: StoryObj = {
  render: () => (
    <div style={rhythm}>
      <Section id="story-md" overline="Rezumat" title="Progresul clasei" lead="Ce au jucat copiii în ultima săptămână.">
        <p style={{ margin: 0 }}>Conținutul secțiunii.</p>
      </Section>
      <Section titleId="story-lg" size="lg" align="center" ink="--violet-700" tint="--violet-100"
        overline="Jocurile" title="La ce te joci azi?" lead="Cinci jocuri, fiecare cu nivelurile lui, de la ușor la mai greu.">
        <p style={{ margin: 0, textAlign: 'center' }}>Conținutul secțiunii.</p>
      </Section>
      <div style={band}>
        <Section titleId="story-scene" size="lg" align="center" tone="scene" overline="Colecția" title="75 de niveluri și tot atâtea abțibilduri">
          <span />
        </Section>
      </div>
    </div>
  ),
};
