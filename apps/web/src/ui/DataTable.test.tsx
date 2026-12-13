import { render, screen } from '@testing-library/react';
import { DataTable } from './DataTable';

describe('DataTable', () => {
  const rows = [{ id: 'a', name: 'Ana', on: true }, { id: 'b', name: 'Bogdan', on: false }];
  it('renders column headers, row headers, hidden headers and per-row markers', () => {
    render(<DataTable label="Oameni" rows={rows} rowKey={(r) => r.id} rowProps={(r) => ({ 'data-testid': 'row', 'data-on': String(r.on) })} data-testid="people"
      columns={[
        { id: 'name', header: 'Nume', rowHeader: true, cell: (r) => r.name },
        { id: 'state', header: 'Stare', cell: (r) => (r.on ? 'pornit' : 'oprit') },
        { id: 'act', header: 'Acțiuni', hiddenHeader: true, cell: (r) => <button type="button">Schimbă {r.name}</button> },
      ]} />);
    const table = screen.getByRole('table', { name: 'Oameni' });
    expect(table.dataset.testid).toBe('people');
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Nume', 'Stare', 'Acțiuni']);
    expect(screen.getAllByRole('rowheader').map((h) => h.textContent)).toEqual(['Ana', 'Bogdan']);
    expect(screen.getAllByTestId('row').map((r) => r.dataset.on)).toEqual(['true', 'false']);
    expect(screen.getByText('Acțiuni').className).toBe('visually-hidden');
  });
  it('shows a caption when given one, and takes its own head and body', () => {
    render(<DataTable label="Listă" caption="Lista mea"><tbody><tr><td>x</td></tr></tbody></DataTable>);
    expect(screen.getByRole('table', { name: 'Lista mea' })).toBeTruthy();
  });
});
