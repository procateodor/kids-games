import type { Meta, StoryObj } from '@storybook/react-vite';

const meta: Meta = { title: 'Foundations' };
export default meta;

const SEMANTIC = ['surface-page', 'surface-card', 'surface-raised', 'text-primary', 'text-secondary', 'text-link', 'action-face',
  'accent-face', 'quiet-face', 'danger-label', 'selected-bg', 'focus-ring', 'plate-bg', 'status-success-bg', 'status-retry-bg',
  'status-error-bg', 'status-warning-bg', 'status-info-bg'];

export const Colours: StoryObj = {
  render: () => (
    <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, listStyle: 'none', padding: 0 }}>
      {SEMANTIC.map((n) => (
        <li key={n} style={{ font: 'var(--type-small)' }}>
          <div style={{ height: 64, borderRadius: 'var(--r-md)', background: `var(--${n})`, boxShadow: 'inset 0 0 0 2px var(--border-subtle)' }} />
          <code>--{n}</code>
        </li>
      ))}
    </ul>
  ),
};

const TYPES = ['display', 'h1', 'h2', 'h3', 'body-lg', 'body', 'small', 'label', 'button-lg', 'button', 'button-sm'];
export const Type: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {TYPES.map((n) => <p key={n} style={{ font: `var(--type-${n})`, margin: 0 }}>--type-{n}: Țup sare în poiană ă â î ș ț</p>)}
    </div>
  ),
};

export const Space: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 8 }}>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
        <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 12, font: 'var(--type-small)' }}>
          <code style={{ width: 90 }}>--space-{n}</code>
          <span style={{ width: `var(--space-${n})`, height: 16, background: 'var(--action-face)' }} />
        </div>
      ))}
    </div>
  ),
};
