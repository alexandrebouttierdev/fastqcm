import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Frontières d'architecture (AGENTS.md § 3, ADR-0001, ADR-0002 et ADR-0007).
const uiLibraries = {
  group: ['react', 'react/*', 'react-dom', 'react-dom/*', 'zustand', 'phaser'],
  message: 'Les packages métier et données sont indépendants de React et de Phaser.',
};
const phaserLibrary = {
  group: ['phaser'],
  message: 'Phaser est réservé au calque d’effets (src/features/attempt/effects).',
};
const dataLibraries = {
  group: ['dexie', 'dexie/*', '@supabase/*'],
  message: 'Dexie et Supabase sont réservés à @fastqcm/data.',
};
const dataPackage = {
  group: ['@fastqcm/data', '@fastqcm/data/*'],
  message: "Seule la racine de composition (src/app) assemble l'accès aux données.",
};
const applicationPackage = {
  group: ['@fastqcm/application'],
  message: 'Le domaine et le contrat JSON ne dépendent pas des cas d’usage.',
};
const contractPackage = {
  group: ['@fastqcm/json-contract', 'zod'],
  message: 'Le domaine ne dépend pas du format d’échange.',
};
const nodeBuiltins = {
  group: ['node:*'],
  message: 'Ce package s’exécute aussi dans le navigateur.',
};
const applicationLayer = {
  group: ['@/app', '@/app/*'],
  message: "src/app dépend des autres dossiers, jamais l'inverse.",
};
const features = {
  group: ['@/features/*'],
  message: 'Une feature ne dépend pas d’une autre : utiliser des imports relatifs en interne.',
};

const restrictImports = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

export default defineConfig(
  globalIgnores([
    '**/dist/',
    '.stryker-tmp/',
    '**/coverage/',
    '**/playwright-report/',
    '**/test-results/',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
      'no-console': 'error',
    },
  },
  {
    files: ['**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['packages/domain/**/*.ts'],
    rules: restrictImports(
      uiLibraries,
      dataLibraries,
      dataPackage,
      contractPackage,
      applicationPackage,
    ),
  },
  {
    files: ['packages/json-contract/src/**/*.ts'],
    ignores: ['**/*.test.ts', '**/testing.ts'],
    rules: restrictImports(
      uiLibraries,
      dataLibraries,
      dataPackage,
      nodeBuiltins,
      applicationPackage,
    ),
  },
  {
    files: ['packages/application/src/**/*.ts'],
    ignores: ['**/*.test.ts', '**/testing.ts'],
    rules: restrictImports(uiLibraries, dataLibraries, dataPackage, nodeBuiltins),
  },
  {
    files: ['packages/data/**/*.ts'],
    rules: restrictImports(uiLibraries),
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite()],
    languageOptions: { globals: globals.browser },
    rules: restrictImports(dataLibraries, phaserLibrary),
  },
  {
    files: ['apps/web/src/{features,components,hooks,lib}/**/*.{ts,tsx}'],
    rules: restrictImports(dataLibraries, dataPackage, applicationLayer, features, phaserLibrary),
  },
  {
    files: ['apps/web/src/features/attempt/effects/**/*.{ts,tsx}'],
    rules: restrictImports(dataLibraries, dataPackage, applicationLayer, features),
  },
  prettier,
);
