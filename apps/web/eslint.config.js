import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';

// Engines are matched by path pattern, never listed: adding an engine changes nothing in this file.
const HOWLER = { group: ['howler'], message: 'Only platform/audio/AudioManager.ts imports howler.' };
const NO_SCREENS = { group: ['@/screens/**', '@/app/**'], message: 'Lower layers do not import screens or the app shell.' };
const OTHER_ENGINES = {
  group: ['@/engines/**', '../../**'],
  message: 'Engines never import each other; use relative imports inside an engine.',
};
const PLATFORM_ONLY = {
  group: ['@/platform/api/**', '@/platform/session/**', '@/platform/entitlements/**', '@/platform/sync/**',
    '@tanstack/*', 'react-hook-form', 'react-aria-components'],
  message: 'Games stay playable without the platform: no API, session, entitlements, sync or adult libraries (doc 02 §9).',
};
const restrict = (...patterns) => ['error', { patterns: [HOWLER, ...patterns] }];

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'coverage', 'playwright-report', 'test-results', 'storybook-static', 'src/content/**', 'src/design/theme-init.js', '!.storybook'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-console': ['warn', { allow: ['warn', 'error', 'log'] }],
      'jsx-a11y/no-autofocus': ['error', { ignoreNonDOM: true }],
      // React Compiler rules of react-hooks 7: the project does not use the compiler, and the kit keeps the latest
      // callbacks in refs on purpose (DECISIONS.md D-015). Rules of hooks and exhaustive deps stay errors.
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'warn',
    },
  },
  { files: ['scripts/**', 'e2e/**', 'build/**', '*.config.{js,ts}', 'public/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } }, rules: { '@typescript-eslint/no-unused-vars': ['error', { caughtErrors: 'none' }] } },

  // ---- Layering rules from doc 05 §2, general to specific ----
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/platform/audio/AudioManager.ts'],
    rules: { 'no-restricted-imports': restrict() },
  },
  {
    files: ['src/screens/**', 'src/app/**'],
    rules: { 'no-restricted-imports': restrict(
      { group: ['@/engines/**'], message: 'Load engines through engine-kit/registry.' },
    ) },
  },
  {
    files: ['src/engine-kit/**'],
    ignores: ['src/engine-kit/__fixtures__/**'],
    rules: { 'no-restricted-imports': restrict(
      NO_SCREENS,
      PLATFORM_ONLY,
      { group: ['@/engines/**'], message: 'The kit reaches engines only through the glob in registry.ts.' },
      { group: ['@/platform/progress/**', '@/platform/catalog/**'],
        message: 'The kit may use platform/audio, i18n and settings only; progress and catalog data arrive as GameHost props.' },
    ) },
  },
  {
    files: ['src/engines/*/**', 'src/engine-kit/__fixtures__/*/**'],
    rules: { 'no-restricted-imports': restrict(
      NO_SCREENS,
      OTHER_ENGINES,
      PLATFORM_ONLY,
      { group: ['@/platform/progress/**', '@/platform/catalog/**', '@/platform/settings/**', '@/platform/offline/**', '@/platform/curriculum/**'],
        message: 'Engine views may use platform/audio and platform/i18n only.' },
    ) },
  },
  {
    files: ['src/engines/*/logic/**', 'src/engines/*/schema.ts', 'src/engine-kit/__fixtures__/*/logic/**'],
    rules: { 'no-restricted-imports': restrict(
      NO_SCREENS,
      OTHER_ENGINES,
      { group: ['react', 'react-dom', 'react-dom/*', 'react-router', 'motion', 'motion/*', 'canvas-confetti', 'zustand', 'zustand/*', '*.css'],
        message: 'Engine logic is pure: no React, DOM, CSS, animation, audio or stores.' },
      { group: ['@/engine-kit/*', '!@/engine-kit/types'], message: 'Logic may import only engine-kit/types.' },
      { group: ['@/platform/**', '@/ui/**', '@/design/**', '../view/**'], message: 'Logic may not import platform, UI or view code.' },
    ) },
  },
);
