import nx from '@nx/eslint-plugin';
import baseConfig from '../../eslint.config.mjs';

// Dependencies flow one way: app → features → shared.

// Matches features/<name>/<deeper>, but not features/<name> or features/<name>/index.
const featureInternalImport =
  'features\\/[^\\/\'"]+\\/(?!index(?:\\.tsx?)?$).+';
// Imports that reach a top-level src folder, via the @/ alias or a relative path.
const appImport = '^(@\\/|(\\.{1,2}\\/)+)app(\\/|$)';
const featuresImport = '^(@\\/|(\\.{1,2}\\/)+)features(\\/|$)';
// Relative paths that climb into a top-level src folder, e.g. ../../shared/router.
const relativeTopLevelImport =
  '^(\\.\\.\\/)+(app|features|shared|test)(\\/|$)';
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
function restrictImports(patterns) {
  return {
    'no-restricted-imports': ['error', { patterns }],
    'no-restricted-syntax': [
      'error',
      ...patterns.map(({ regex, message }) => ({
        selector: `ImportExpression[source.value=/${regex}/]`,
        message,
      })),
    ],
  };
}

export default [
  ...nx.configs['flat/react'],
  ...baseConfig,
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
];
