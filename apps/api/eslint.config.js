import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// The API may import the shared packages and its own code only; never the web app (doc 16 §1).
const LAYERS = {
  patterns: [
    { group: ['@poiana/web', '@poiana/web/**', '**/apps/web/**'], message: 'The API never imports the web app.' },
    { group: ['@poiana/tokens', '@poiana/tokens/**'], message: 'Design tokens belong to the web app.' },
    { group: ['react', 'react-dom', 'react-dom/*'], message: 'No React on the server.' },
  ],
};

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'test/fixtures'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,js,mjs}'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-console': 'error',
      'no-restricted-imports': ['error', LAYERS],
    },
  },
  // Entry points print one line before the logger exists, or when it cannot be built.
  { files: ['scripts/**', 'src/db/migrate.ts', 'src/index.ts'], rules: { 'no-console': 'off' } },
);
