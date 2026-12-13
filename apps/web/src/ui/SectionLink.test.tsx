import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { isSectionActive } from './SectionLink';
import { PillGroup, PillLink } from './Pill';

describe('section links (trailing slash, D-101)', () => {
  it('a section is current with or without its slash, and on the pages under it', () => {
    expect(isSectionActive('/jocuri', '/jocuri/')).toBe(true);
    expect(isSectionActive('/jocuri/', '/jocuri/')).toBe(true);
    expect(isSectionActive('/jocuri/drumul-lui-tup/', '/jocuri/')).toBe(true);
    expect(isSectionActive('/jocurile', '/jocuri/')).toBe(false);
    expect(isSectionActive('/album', '/jocuri/')).toBe(false);
  });

  it('marks the current tab aria-current="page" at the slash-less address', () => {
    render(<MemoryRouter initialEntries={['/album']}>
      <PillGroup as="nav" label="nav"><PillLink to="/jocuri/" icon="play">Jocuri</PillLink><PillLink to="/album/" icon="sticker">Album</PillLink></PillGroup>
    </MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Album' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Jocuri' }).getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('link', { name: 'Jocuri' }).getAttribute('href')).toBe('/jocuri/');
  });
});
