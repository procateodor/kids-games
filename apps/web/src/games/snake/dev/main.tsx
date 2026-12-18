import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/design/fonts.css';
import '@/design/theme-fonts.css';
import { SnakeDev } from './SnakeDev';

/** Mounts the dev page on its own (`/src/games/snake/dev/index.html` on the dev server); not part of any build. */
createRoot(document.getElementById('root')!).render(<StrictMode><SnakeDev /></StrictMode>);
