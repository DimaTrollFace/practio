import { describe, expect, it } from 'vitest';
import { BcryptPasswordHasher } from './bcrypt-password-hasher';

const PASSWORD = 'secret';
// Cost 10, bcrypt's default. Login compares against '' when the account is
// missing, and that comparison has to cost as much as a stored hash.
const STORED_HASH =
  '$2b$10$wfOdF/u6CA5UWiEehrk26.67svfLZQ8BCfIWyKHzh37zRkYcWzryS';
const SAMPLES = 3;

function median(samples: number[]): number {
  const sorted = [...samples].sort((left, right) => left - right);

  return sorted[Math.floor(sorted.length / 2)];
}

async function elapsed(run: () => Promise<void>): Promise<number> {
  const start = process.hrtime.bigint();
  await run();

  return Number(process.hrtime.bigint() - start) / 1e6;
}

describe('BcryptPasswordHasher', () => {
  it('hashes a password that compare accepts and rejects a different one', async () => {
    const hasher = new BcryptPasswordHasher();
    const hashed = await hasher.hash(PASSWORD);

    await expect(hasher.checkIsMatching(PASSWORD, hashed)).resolves.toBe(true);
    await expect(hasher.checkIsMatching('different', hashed)).resolves.toBe(
      false,
    );
  });

  it('spends as long rejecting an empty hash as a stored hash', async () => {
    const hasher = new BcryptPasswordHasher();
    const stored: number[] = [];
    const empty: number[] = [];

    await expect(hasher.checkIsMatching(PASSWORD, STORED_HASH)).resolves.toBe(
      true,
    );

    const rejected = async (hash: string): Promise<void> => {
      await expect(hasher.checkIsMatching('wrong', hash)).resolves.toBe(false);
    };

    for (let sample = 0; sample < SAMPLES; sample += 1) {
      stored.push(await elapsed(() => rejected(STORED_HASH)));
      empty.push(await elapsed(() => rejected('')));
    }

    expect(median(empty)).toBeGreaterThan(median(stored) / 2);
  });
});
