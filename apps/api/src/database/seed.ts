import 'reflect-metadata';
import { hash } from 'bcrypt';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { PasswordResetTokenOrmEntity } from '../modules/auth/adapters/out/persistence/password-reset-token.orm-entity';
import { RefreshSessionOrmEntity } from '../modules/auth/adapters/out/persistence/refresh-session.orm-entity';
import { UserOrmEntity } from '../modules/users/user.orm-entity';

const DEMO_EMAIL = 'demo@practio.dev';
const DEMO_PASSWORD = 'practio';
const DEMO_FIRST_NAME = 'Demo';
const DEMO_LAST_NAME = 'User';
// Same cost as BcryptPasswordHasher.
const BCRYPT_COST = 10;

for (const path of ['apps/api/.env', '.env']) {
  if (existsSync(path)) process.loadEnvFile(path);
}

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed when NODE_ENV is production');
  }

  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER ?? 'practio',
    password: process.env.DB_PASSWORD ?? 'practio',
    database: process.env.DB_NAME ?? 'practio',
    entities: [
      UserOrmEntity,
      RefreshSessionOrmEntity,
      PasswordResetTokenOrmEntity,
    ],
    synchronize: true,
  });

  await dataSource.initialize();

  try {
    const users = dataSource.getRepository(UserOrmEntity);
    const passwordHash = await hash(DEMO_PASSWORD, BCRYPT_COST);
    const existing = await users.findOneBy({ email: DEMO_EMAIL });

    if (existing) {
      existing.passwordHash = passwordHash;
      existing.firstName = DEMO_FIRST_NAME;
      existing.lastName = DEMO_LAST_NAME;
      await users.save(existing);
    } else {
      await users.save(
        users.create({
          email: DEMO_EMAIL,
          passwordHash,
          firstName: DEMO_FIRST_NAME,
          lastName: DEMO_LAST_NAME,
        }),
      );
    }

    console.log(`Demo user ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
