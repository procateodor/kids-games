import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it } from 'vitest';
import { lookWith } from '@/test/wardrobe';
import { emptyAvatar, useAvatar } from './store';
import { ToMe, YourRow } from './ToMe';

/* The ways from the league's page to the child's own. */
afterEach(() => useAvatar.setState(emptyAvatar));
const show = () => render(<MemoryRouter><ToMe locale="ro" /><YourRow you="Tu" locale="ro" /></MemoryRouter>);

it('invites once a child who has made nobody yet; their row stays „Tu” and leads there too', () => {
  show();
  expect(screen.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['Fă-ți personajul', '/jocuri/profil/'], ['Tu', '/jocuri/profil/']]);
});

it('shows the name of the character beside „Tu”, also one never turned', () => {
  useAvatar.setState({ look: lookWith() });
  show();
  expect(screen.getByRole('link', { name: 'Personajul tău: Vulpița Veselă' })).toBeInTheDocument();
  expect(screen.getByText('Tu').closest('a')).toHaveTextContent('TuVulpița Veselă');
});
