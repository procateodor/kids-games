import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y'],
  staticDirs: ['../public'],                               // the „Voce” review story plays the files
  framework: { name: '@storybook/react-vite', options: {} },
  core: { disableTelemetry: true },
  async viteFinal(cfg) {
    // The PWA plugin, the theme snippet and the loading picture belong to the app build, not the workbench.
    cfg.plugins = (cfg.plugins ?? []).flat().filter((p) => {
      const name = p && typeof p === 'object' && 'name' in p ? String(p.name) : '';
      return !name.startsWith('vite-plugin-pwa') && name !== 'poiana-theme-init' && name !== 'poiana-boot-screen';
    });
    return cfg;
  },
};
export default config;
