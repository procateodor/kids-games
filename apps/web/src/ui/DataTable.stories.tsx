import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { DataTable } from './DataTable';

const meta: Meta = { title: 'Library/DataTable' };
export default meta;

const members = [
  { id: '1', name: 'Ana Pop', email: 'ana@example.test', role: 'Proprietar', classes: 1 },
  { id: '2', name: 'Ion Ionescu', email: 'ion@example.test', role: 'Profesor', classes: 3 },
  { id: '3', name: 'Maria Rusu', email: 'maria@example.test', role: 'Administrator', classes: 12 },
];

/** A school's members: a hidden header over the row buttons, which sit level with the words (`verticalAlign="middle"`);
 *  a `numeric` column of counts, end-aligned. */
export const Members: StoryObj = {
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <DataTable label="Membrii școlii" rows={members} rowKey={(m) => m.id}
        columns={[
          { id: 'name', header: 'Nume', cell: (m) => <>{m.name}<br /><span style={{ font: 'var(--type-small)', color: 'var(--text-secondary)' }}>{m.email}</span></> },
          { id: 'role', header: 'Rol', cell: (m) => m.role },
          { id: 'classes', header: 'Clase', numeric: true, cell: (m) => m.classes },
          { id: 'act', header: 'Acțiuni', hiddenHeader: true, cell: (m) => <Button size="sm" variant="quiet" aria-label={`Scoate din școală: ${m.name}`}>Scoate</Button> },
        ]} />
    </div>
  ),
};

const switches = [
  { key: 'checkout', about: 'Plata cu cardul pe pagina furnizorului.', on: true },
  { key: 'maintenance', about: 'Arată o pagină de întreținere în loc de aplicație.', on: false },
];

/** The back office: a caption, row headers, long cells aligned to the top. In a narrow frame it scrolls sideways and
 *  its wrapper becomes a named region that takes keyboard focus. */
export const BackOffice: StoryObj = {
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <DataTable label="Comutatoare" caption="Comutatoare" verticalAlign="top" rows={switches} rowKey={(s) => s.key}
        columns={[
          { id: 'name', header: 'Comutator', rowHeader: true, cell: (s) => <><code>{s.key}</code><div>{s.about}</div></> },
          { id: 'state', header: 'Stare', cell: (s) => (s.on ? 'Pornit' : 'Oprit') },
          { id: 'change', header: 'Schimbă', hiddenHeader: true, cell: (s) => <Button variant="secondary">{s.on ? 'Oprește' : 'Pornește'}</Button> },
        ]} />
    </div>
  ),
};
