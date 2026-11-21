import { ValidationError } from 'yup';
import { describe, expect, it } from 'vitest';
import { genderInputSchema } from './gender-input';

async function invalidPaths(values: Record<string, unknown>) {
  try {
    await genderInputSchema.validate(values, { abortEarly: false });
    return [];
  } catch (error) {
    return [
      ...new Set((error as ValidationError).inner.map((inner) => inner.path)),
    ];
  }
}

describe('genderInputSchema', () => {
  it('trims the title', async () => {
    await expect(
      genderInputSchema.validate({ title: '  Female ' }),
    ).resolves.toEqual({ title: 'Female' });
  });

  it('accepts a title of 50 characters', async () => {
    await expect(invalidPaths({ title: 'a'.repeat(50) })).resolves.toEqual([]);
  });

  it.each([
    ['missing', {}],
    ['empty', { title: '' }],
    ['only spaces', { title: '   ' }],
    ['longer than 50', { title: 'a'.repeat(51) }],
  ])('rejects a title that is %s', async (_label, values) => {
    await expect(invalidPaths(values)).resolves.toEqual(['title']);
  });
});
