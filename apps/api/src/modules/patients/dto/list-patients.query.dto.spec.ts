import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { ListPatientsQueryDto } from './list-patients.query.dto';

// Query params always arrive as strings, as the ValidationPipe receives them.
function toDto(query: Record<string, string>): ListPatientsQueryDto {
  return plainToInstance(ListPatientsQueryDto, query);
}

async function invalidFields(query: Record<string, string>) {
  const errors = await validate(toDto(query));
  return errors.map((error) => error.property);
}

describe('ListPatientsQueryDto', () => {
  it('fills the defaults for an empty query', async () => {
    const dto = toDto({});

    expect(dto).toMatchObject({
      limit: 20,
      offset: 0,
      orderBy: 'name',
      order: 'asc',
    });
    expect(dto.search).toBeUndefined();
    expect(dto.genderId).toBeUndefined();
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('turns numeric strings into numbers', async () => {
    const dto = toDto({ limit: '50', offset: '100' });

    expect(dto.limit).toBe(50);
    expect(dto.offset).toBe(100);
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('trims the search before checking its length', async () => {
    const dto = toDto({ search: `  ${'a'.repeat(100)}  ` });

    expect(dto.search).toBe('a'.repeat(100));
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('collapses runs of whitespace inside the search', () => {
    expect(toDto({ search: 'Ada \t  Lovelace' }).search).toBe('Ada Lovelace');
  });

  it('accepts every sort field and a gender id', async () => {
    for (const orderBy of ['name', 'dateOfBirth', 'createdAt']) {
      await expect(invalidFields({ orderBy })).resolves.toEqual([]);
    }
    await expect(
      invalidFields({ genderId: '6f1c8a52-3b8e-4c2a-9f0e-2d4b7a1c5e90' }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['limit', '0'],
    ['limit', '101'],
    ['offset', '-1'],
    ['orderBy', 'email'],
    ['order', 'up'],
    ['genderId', 'female'],
    ['search', 'a'.repeat(101)],
  ])('rejects %s=%s', async (field, value) => {
    await expect(invalidFields({ [field]: value })).resolves.toEqual([field]);
  });
});
