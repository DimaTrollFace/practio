import nx from '@nx/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';
import checkFile from 'eslint-plugin-check-file';
import baseConfig from '../../eslint.config.mjs';

// react-feature-architecture: app → pages → features → entities → shared.
// The rules are at `warn` while the migration is in progress; they become
// `error` once every layer is clean. Imports inside one slice are internal
// and not checked, so `default: 'disallow'` also forbids sibling slices.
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
      'warn',
      { '**/*.{ts,tsx}': 'KEBAB_CASE' },
      { ignoreMiddleExtensions: true },
    ],
    'check-file/folder-naming-convention': [
      'warn',
      { '**/src/**/': 'KEBAB_CASE' },
    ],

    'boundaries/no-unknown-dependencies': 'warn',
    'boundaries/no-unknown-files': 'warn',

    // Each layer imports only the public API of the layers below it.
    'boundaries/dependencies': [
      'warn',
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

// Dependencies flow one way: app → features → shared.

// Matches features/<name>/<deeper>, but not features/<name> or features/<name>/index.
const featureInternalImport =
  'features\\/[^\\/\'"]+\\/(?!index(?:\\.tsx?)?$).+';
// Imports that reach a top-level src folder, via the @/ alias or a relative path.
// app/store is left to boundaries/dependencies, which allows it only for type
// imports from shared/store and for specs.
const appImport = '^(@\\/|(\\.{1,2}\\/)+)app(\\/(?!store(\\/|$))|$)';
const featuresImport = '^(@\\/|(\\.{1,2}\\/)+)features(\\/|$)';
// Relative paths that climb into a top-level src folder, e.g. ../../shared/router.
const relativeTopLevelImport = '^(\\.\\.\\/)+(app|features|shared|test)(\\/|$)';
// Matches @/shared/<module>/<deeper>, but not @/shared/<module>.
const sharedInternalImport = '^@\\/shared\\/[^\\/\'"]+\\/.+';

const featureInternalPattern = {
  regex: featureInternalImport,
  message: 'Import features only through their public API (features/<name>).',
};
// Inside a shared module, files import each other with relative paths,
// so this only catches imports from outside the module.
const sharedInternalPattern = {
  regex: sharedInternalImport,
  message:
    'Import shared modules only through their public API (@/shared/<module>).',
};
const relativeTopLevelPattern = {
  regex: relativeTopLevelImport,
  message: 'Use the @/ alias for imports across top-level folders.',
};
const appPattern = {
  regex: appImport,
  message: 'features/ and shared/ must not import from app/.',
};
const featuresPattern = {
  regex: featuresImport,
  message: 'shared/ must not import from features/.',
};

// A later config object replaces the rule's options instead of merging them,
// so each scope lists every pattern that applies to it.
// One createApi: src/shared/api/base-api.ts. Slices inject endpoints.
const singleCreateApi = {
  selector: "CallExpression[callee.name='createApi']",
  message:
    'Use baseApi.injectEndpoints; the only createApi is in shared/api/base-api.ts.',
};

function restrictImports(patterns, { allowCreateApi = false } = {}) {
  return {
    'no-restricted-imports': ['error', { patterns }],
    'no-restricted-syntax': [
      'error',
      ...patterns.map(({ regex, message }) => ({
        selector: `ImportExpression[source.value=/${regex}/]`,
        message,
      })),
      ...(allowCreateApi ? [] : [singleCreateApi]),
    ],
  };
}

export default [
  ...nx.configs['flat/react'],
  ...baseConfig,
  boundariesConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: restrictImports([
      featureInternalPattern,
      sharedInternalPattern,
      relativeTopLevelPattern,
    ]),
  },
  {
    files: ['src/features/**/*.{ts,tsx,js,jsx}'],
    rules: restrictImports([
      featureInternalPattern,
      sharedInternalPattern,
      relativeTopLevelPattern,
      appPattern,
    ]),
  },
  {
    files: ['src/shared/**/*.{ts,tsx,js,jsx}'],
    rules: restrictImports([
      featureInternalPattern,
      sharedInternalPattern,
      relativeTopLevelPattern,
      appPattern,
      featuresPattern,
    ]),
  },
  {
    files: ['src/shared/api/base-api.ts'],
    rules: restrictImports(
      [
        featureInternalPattern,
        sharedInternalPattern,
        relativeTopLevelPattern,
        appPattern,
        featuresPattern,
      ],
      { allowCreateApi: true },
    ),
  },
];
