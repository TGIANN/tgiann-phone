import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { plugin as shadcn } from '@shadcn/lint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // Design-system lint: the shadcn primitives in src/components/ui are the
    // contract, screens compose them instead of restyling them. Sizes in this
    // phone are calc(var(--u)*N) arbitrary values and theme colors come from
    // style props on purpose, so the arbitrary / inline-style rules stay off.
    // Tailwind color classes must be theme tokens (--color-ph-* in index.css).
    files: ['src/**/*.{ts,tsx}'],
    plugins: { shadcn },
    settings: {
      shadcn: {
        ui: '@/components/ui',
        note: 'Phone UI: sizes are calc(var(--u)*N), colors come from useSettingsTheme(); restyle a ui/ primitive only through its own props.',
      },
    },
    rules: {
      'shadcn/no-restyle': ['error', { allow: ['layout'] }],
      'shadcn/no-raw-colors': 'error',
      'shadcn/require-static-classes': 'error',
      'shadcn/no-unknown-classes': 'error',
    },
  },
  {
    // The primitives themselves are the place where classes are set
    files: ['src/components/ui/**'],
    rules: {
      'shadcn/no-restyle': 'off',
    },
  },
])
