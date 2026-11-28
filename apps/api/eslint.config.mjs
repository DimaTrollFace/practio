import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  {
    // A repository injected directly runs outside the caller's transaction
    // without any error. Read TransactionHost#tx instead.
    files: ['src/modules/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@nestjs/typeorm',
              importNames: [
                'InjectRepository',
                'InjectEntityManager',
                'InjectDataSource',
              ],
              message:
                'Use TransactionHost<TransactionalAdapterTypeOrm> and read txHost.tx, so the adapter joins TransactionRunner transactions.',
            },
          ],
        },
      ],
    },
  },
];
