import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { applyBrand, applyTheme, storedBrand, storedTheme } from './theme';

// the runbook restores its own place on refresh (by section, see App): page heights settle late, pixels drift
history.scrollRestoration = 'manual';
applyTheme(storedTheme());
applyBrand(storedBrand());
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
