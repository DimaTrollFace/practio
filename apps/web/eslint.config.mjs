import nx from '@nx/eslint-plugin';
import baseConfig from '../../eslint.config.mjs';

// Matches features/<name>/<deeper>, but not features/<name> or features/<name>/index.
const featureInternalImport =
  'features\\/[^\\/\'"]+\\/(?!index(?:\\.tsx?)?$).+';

export default [
  ...nx.configs['flat/react'],
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: featureInternalImport,
              message:
                'Import features only through their public API (features/<name>).',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: `ImportExpression[source.value=/${featureInternalImport}/]`,
          message:
            'Import features only through their public API (features/<name>).',
        },
      ],
    },
  },
];
