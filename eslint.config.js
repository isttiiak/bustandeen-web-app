import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import security from 'eslint-plugin-security';
import eslintComments from '@eslint-community/eslint-plugin-eslint-comments';
import prettierConfig from 'eslint-config-prettier';
import globals from 'globals';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/dist-ssr/**',
      '**/coverage/**',
      'frontend/test-results/**',
      'frontend/playwright-report/**',
      '**/.vercel/**',
      'frontend/dev-dist/**',
    ],
  },

  js.configs.recommended,
  ...tsPlugin.configs['flat/recommended'],
  prettierConfig,

  {
    plugins: {
      '@eslint-community/eslint-comments': eslintComments,
    },
    rules: {
      // Animation features are lazy (LazyMotion in frontend/src/main.tsx): use
      // `m`, never the full `motion` component, which bundles every feature.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'framer-motion',
              importNames: ['motion'],
              message: 'Import { m as motion } instead (LazyMotion, see frontend/src/main.tsx).',
            },
          ],
        },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // Explicit escape hatch: `any` is an error, but can be disabled inline —
      // as long as the disable comment explains why (enforced below).
      '@typescript-eslint/no-explicit-any': 'error',
      '@eslint-community/eslint-comments/require-description': ['error', { ignore: [] }],
      // Destructuring-to-omit (`const { a, b, ...rest } = x`) is the standard
      // way to strip fields before a response/write — the omitted names are
      // intentionally unused.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      // `condition && doSomething()` is used throughout as a shorthand guard —
      // allow the short-circuit idiom instead of flagging every call site.
      '@typescript-eslint/no-unused-expressions': [
        'error',
        { allowShortCircuit: true, allowTernary: true },
      ],
    },
  },

  // Backend (+ the Vercel function entry at /api) — Node, ESM
  {
    files: ['backend/src/**/*.ts', 'api/**/*.ts'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.node,
    },
    plugins: { security },
    rules: {
      ...security.configs.recommended.rules,
    },
  },

  // security/detect-object-injection cannot see TypeScript types, so it flags
  // every `record[key]`. In these files every such key is a closed union the
  // compiler enforces (PrayerId: fajr..isha, or a 0-6 weekday), never request
  // input, so injection is not possible here. The rule stays ON everywhere
  // else, where keys can come from data (there it was fixed with Maps instead).
  {
    files: [
      'backend/src/services/salat.service.ts',
      'backend/src/services/salatDebt.service.ts',
      'backend/src/services/naseehInsights.service.ts',
      'backend/src/services/naseehPlan.service.ts',
      'backend/src/services/insights.service.ts',
      'backend/src/services/noor.service.ts',
      'backend/src/services/social.service.ts',
    ],
    rules: { 'security/detect-object-injection': 'off' },
  },

  // Backend e2e tests — plain Node ESM JS, run under Jest
  {
    files: ['backend/tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node, ...globals.jest, jasmine: 'readonly' },
    },
  },

  // Node-context config files that live under frontend/ or the repo root
  {
    files: [
      'frontend/vite.config.ts',
      'frontend/vite.ssr.config.ts',
      'frontend/vitest.config.ts',
      'frontend/coreAlias.ts',
      'packages/core/vitest.config.ts',
      'frontend/playwright.config.ts',
      'frontend/e2e/**/*.ts',
      'frontend/tailwind.config.js',
      'frontend/postcss.config.js',
      'eslint.config.js',
    ],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.node,
    },
  },

  // Build-time and CI Node scripts (city dataset, OG image, SSG prerender,
  // audit gate) — not shipped to the browser.
  {
    files: ['frontend/scripts/**/*.mjs', 'scripts/**/*.mjs', 'packages/*/scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.node,
    },
  },

  // Core: shared with the native app, so it never touches the browser (its tsconfig has no DOM
  // either). What it needs from a host comes through coreEnv().
  {
    files: ['packages/core/src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'fetch'].map(
          (name) => ({
            name,
            message: 'Core has no browser: use coreEnv() (packages/core/src/env.ts).',
          })
        ),
      ],
      'no-restricted-imports': [
        'error',
        { patterns: ['react', 'react-*', 'i18next', '**/frontend/**', '**/backend/**'] },
      ],
    },
  },

  // Frontend — React + TS, browser
  {
    files: ['frontend/src/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      'react-hooks': reactHooks.configs.flat['recommended-latest'].plugins['react-hooks'],
    },
    rules: {
      // Only the two long-standing, always-a-real-bug rules. react-hooks@7
      // bundles a much larger "recommended-latest" set aimed at React
      // Compiler readiness (set-state-in-effect, purity, immutability, …)
      // that flags plenty of idiomatic, working code across this app —
      // adopting those wholesale would mean refactoring, not linting.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  // Accessibility (audit T3.5, UX-04). The jsx-a11y-x fork: the original
  // eslint-plugin-jsx-a11y does not support ESLint 10. Recommended set, as
  // errors; the rendered DOM is also checked by axe in e2e/a11y.spec.ts.
  {
    files: ['frontend/src/**/*.tsx'],
    ...jsxA11y.configs.recommended,
    rules: {
      ...jsxA11y.configs.recommended.rules,
      // Setting rows wrap their toggle in a <label> whose text sits a few
      // elements deep (title + hint paragraphs); the default depth of 2 misses it.
      'jsx-a11y-x/label-has-associated-control': ['error', { depth: 4 }],
    },
  },
];
