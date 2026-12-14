import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Modal } from './Modal';
import { Sheet } from './Drawer';
import { Menu } from './Menu';
import { Button } from '../Button';

const meta: Meta = { title: 'Primitives/Overlays' };
export default meta;

export const ModalOpen: StoryObj = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Deschide</Button>
        <Modal open={open} onClose={() => setOpen(false)} title="Ștergi tot progresul de pe acest dispozitiv?" role="alertdialog"
          footer={<><Button variant="quiet" autoFocus onClick={() => setOpen(false)}>Renunță</Button><Button variant="destructive">Șterge progresul</Button></>}>
          <p>Abțibildurile și raportul se pierd. Acțiunea nu poate fi anulată.</p>
        </Modal>
      </>
    );
  },
};

export const SheetOpen: StoryObj = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Setări</Button>
        <Sheet open={open} onClose={() => setOpen(false)} title="Setări"><p>Conținutul setărilor.</p></Sheet>
      </>
    );
  },
};

export const MenuButton: StoryObj = {
  render: () => (
    <Menu label="Română" ariaLabel="Limbă: Română" icon="globe" onAction={() => {}}
      items={[{ id: 'ro', label: 'Română', lang: 'ro', selected: true }, { id: 'en', label: 'English', lang: 'en' }]} />
  ),
};
