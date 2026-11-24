import nx from '@nx/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';
import checkFile from 'eslint-plugin-check-file';
import baseConfig from '../../eslint.config.mjs';

// react-feature-architecture: app → pages → features → entities → shared.
// Imports inside one slice are internal and not checked, so
// `default: 'disallow'` also forbids sibling slices.
const LAYERS = ['app', 'pages', 'features', 'entities', 'shared'];
// Layers whose slices are reached from outside only through index.ts.
// shared/ segments may expose per-component entry points.
const SLICED_LAYERS = new Set(['pages', 'features', 'entities']);

function layer(type) {
  return { element: { type } };
}

// The target as an outsider may import it: its public API when it is sliced.
function publicApi(type) {
  return SLICED_LAYERS.has(type)
    ? { element: { type, fileInternalPath: 'index.{ts,tsx}' } }
    : layer(type);
}

const boundariesConfig = {
  files: ['src/**/*.{ts,tsx}'],
  plugins: { boundaries, 'check-file': checkFile },
  settings: {
    'import/resolver': {
      typescript: {
        alwaysTryTypes: true,
        // References tsconfig.app.json and tsconfig.spec.json; listing those
        // two directly does not resolve the @/ alias.
        project: `${import.meta.dirname}/tsconfig.json`,
      },
    },
    // Without these, eslint-plugin-import parses only .js dependencies, so
    // import/no-cycle never sees the graph of .ts/.tsx files.
    'import/extensions': ['.ts', '.tsx'],
    'import/parsers': { '@typescript-eslint/parser': ['.ts', '.tsx'] },
    'boundaries/root-path': import.meta.dirname,
    'boundaries/include': ['src/**/*'],
    // The entry file only mounts the app.
    'boundaries/ignore': ['src/main.tsx'],
    'boundaries/elements': [
      { type: 'app', pattern: 'src/app', partialMatch: false },
      ...[...SLICED_LAYERS].map((type) => ({
        type,
        pattern: `src/${type}/*`,
        partialMatch: false,
        capture: ['slice'],
      })),
      {
        type: 'shared',
        pattern: 'src/shared/*',
        partialMatch: false,
        capture: ['segment'],
      },
      // Test helpers (render, fake session, …) for spec files.
      { type: 'test', pattern: 'src/test', partialMatch: false },
    ],
    'boundaries/files': [
      { pattern: 'src/**/*.spec.{ts,tsx}', category: 'spec' },
    ],
  },
  rules: {
    // kebab-case for every file and folder, components and hooks included.
    // ignoreMiddleExtensions lets names like gender.types.ts pass.
    'check-file/filename-naming-convention': [
      'error',
      { '**/*.{ts,tsx}': 'KEBAB_CASE' },
      { ignoreMiddleExtensions: true },
    ],
    'check-file/folder-naming-convention': [
      'error',
      { '**/src/**/': 'KEBAB_CASE' },
    ],

    'boundaries/no-unknown-dependencies': 'error',
    'boundaries/no-unknown-files': 'error',

    // No import cycles, inside a slice or across layers. Layer rules can't
    // catch a cycle between files of one slice, or through a slice's
    // index.ts. `import type` is erased at build time, so it is not counted.
    'import/no-cycle': ['error', { ignoreExternal: true }],

    // Each layer imports only the public API of the layers below it.
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        policies: [
          ...LAYERS.slice(0, -1).map((type, index) => ({
            from: layer(type),
            allow: { to: LAYERS.slice(index + 1).map(publicApi) },
          })),
          {
            from: layer('shared'),
            allow: { to: layer('shared') },
          },
          // The one upward import: shared/store reads RootState/AppDispatch
          // from app/store. Type-only, so there is no runtime cycle.
          {
            from: {
              element: { type: 'shared', captured: { segment: 'store' } },
            },
            allow: {
              to: layer('app'),
              dependency: { kind: 'type' },
            },
          },
          {
            from: layer('test'),
            allow: { to: [...LAYERS, 'test'].map(publicApi) },
          },
          // Specs use the test helpers and the real store, to seed or reset
          // the RTK Query cache.
          {
            from: { file: { categories: 'spec' } },
            allow: {
              to: [
                layer('test'),
                { element: { type: 'app', fileInternalPath: 'store/**' } },
              ],
            },
          },
        ],
      },
    ],
  },
};

// Two import checks boundaries/dependencies cannot express, applied to static
// imports and to import() calls (lazy routes).
const IMPORT_PATTERNS = [
  {
    // Inside a slice, files import each other with relative paths, so this
    // only catches imports that skip a slice's index.ts.
    regex: '^@\\/(pages|features|entities)\\/[^\\/\'"]+\\/.+',
    message:
      'Import pages, features and entities only through their index.ts (@/<layer>/<slice>).',
  },
  {
    regex: '^(\\.\\.\\/)+(app|pages|features|entities|shared|test)(\\/|$)',
    message: 'Use the @/ alias for imports across top-level folders.',
  },
];

// One createApi: src/shared/api/base-api.ts. Slices inject endpoints.
const SINGLE_CREATE_API = {
  selector: "CallExpression[callee.name='createApi']",
  message:
    'Use baseApi.injectEndpoints; the only createApi is in shared/api/base-api.ts.',
};

// A later config object replaces a rule's options instead of merging them,
// so the base-api override repeats the import checks.
function restrictImports({ allowCreateApi = false } = {}) {
  return {
    'no-restricted-imports': ['error', { patterns: IMPORT_PATTERNS }],
    'no-restricted-syntax': [
      'error',
      ...IMPORT_PATTERNS.map(({ regex, message }) => ({
        selector: `ImportExpression[source.value=/${regex}/]`,
        message,
      })),
      ...(allowCreateApi ? [] : [SINGLE_CREATE_API]),
    ],
  };
}

export default [
  ...nx.configs['flat/react'],
  ...baseConfig,
  boundariesConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: restrictImports(),
  },
  {
    files: ['src/shared/api/base-api.ts'],
    rules: restrictImports({ allowCreateApi: true }),
  },
];
