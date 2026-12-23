import type { Meta, StoryObj } from '@storybook/react-vite';
import { createMemoryRouter, RouterProvider } from 'react-router';
import CommandPalette from './CommandPalette';

const meta: Meta = { title: 'Library/CommandPalette' };
export default meta;

/** The adults' command palette (D-117, cmdk in our dialog), as Ctrl+K opens it: pages and settings. */
export const Open: StoryObj = {
  render: () => {
    const router = createMemoryRouter([{ path: '*', element: <CommandPalette open onClose={() => {}} onLeave={() => {}} /> }]);
    return <RouterProvider router={router} />;
  },
};
