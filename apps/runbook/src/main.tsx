import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { watchKeyboardFocus } from '@poiana/ui';
import { applyBrand, applyTheme, storedBrand, storedTheme } from './theme';

// the runbook restores its own place on refresh (by section, see App): page heights settle late, pixels drift
history.scrollRestoration = 'manual';
applyTheme(storedTheme());
applyBrand(storedBrand());
watchKeyboardFocus();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
