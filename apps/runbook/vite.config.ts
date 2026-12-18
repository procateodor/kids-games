import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The runbook (D-125): a Vite site that shows @poiana/ui. Tailwind v4 compiles the library's stylesheet, which lists the
// library's sources with @source, so classes used only inside packages/ui are generated too.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@ui': fileURLToPath(new URL('../../packages/ui/src', import.meta.url)) } },
  server: { port: 5180, strictPort: true },
  build: { target: ['safari16.4', 'chrome111', 'firefox128'] },
});
