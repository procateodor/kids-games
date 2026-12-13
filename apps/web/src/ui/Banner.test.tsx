import { render, screen } from '@testing-library/react';
import { Banner } from './Banner';

describe('Banner', () => {
  it('keeps the calm note for info and warning, and announces success politely and an error at once', () => {
    render(<>
      <Banner>Notă</Banner>
      <Banner tone="warning">Atenție</Banner>
      <Banner tone="success">Salvat.</Banner>
      <Banner tone="error" data-testid="err">Nu a mers.</Banner>
      <Banner tone="info" role="status">Ești offline.</Banner>
    </>);
    expect(screen.getAllByRole('note').map((n) => n.textContent)).toEqual(['Notă', 'Atenție']);
    expect(screen.getAllByRole('status').map((n) => n.textContent)).toEqual(['Salvat.', 'Ești offline.']);
    expect(screen.getByRole('alert').textContent).toBe('Nu a mers.');
    expect(screen.getByTestId('err').dataset.tone).toBe('error');
  });
  it('can sit inside a line of text', () => {
    render(<p>Adresa <Banner as="span" tone="error">Nu a mers.</Banner></p>);
    expect(screen.getByRole('alert').tagName).toBe('SPAN');
  });
});
