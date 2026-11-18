import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ROLES } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { ListUsersQueryDto } from './list-users.query.dto';

// Query params always arrive as strings, as the ValidationPipe receives them.
function toDto(query: Record<string, string>): ListUsersQueryDto {
  return plainToInstance(ListUsersQueryDto, query);
}

async function invalidFields(query: Record<string, string>) {
  const errors = await validate(toDto(query));
  return errors.map((error) => error.property);
}

describe('ListUsersQueryDto', () => {
  it('fills the defaults for an empty query', async () => {
    const dto = toDto({});

    expect(dto).toMatchObject({
      limit: 20,
      offset: 0,
      orderBy: 'name',
      order: 'asc',
    });
    expect(dto.search).toBeUndefined();
    expect(dto.role).toBeUndefined();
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

  it('accepts every sort field, direction and role', async () => {
    for (const orderBy of ['name', 'email', 'createdAt']) {
      await expect(invalidFields({ orderBy })).resolves.toEqual([]);
    }
    for (const order of ['asc', 'desc']) {
      await expect(invalidFields({ order })).resolves.toEqual([]);
    }
    for (const role of ROLES) {
      await expect(invalidFields({ role })).resolves.toEqual([]);
    }
  });

  it.each([
    ['limit', '0'],
    ['limit', '101'],
    ['limit', '2.5'],
    ['limit', 'ten'],
    ['offset', '-1'],
    ['offset', '1.5'],
    ['orderBy', 'role'],
    ['order', 'up'],
    ['role', 'ghost'],
    ['search', 'a'.repeat(101)],
  ])('rejects %s=%s', async (field, value) => {
    await expect(invalidFields({ [field]: value })).resolves.toEqual([field]);
  });

  it('accepts the limit boundaries', async () => {
    await expect(invalidFields({ limit: '1' })).resolves.toEqual([]);
    await expect(invalidFields({ limit: '100' })).resolves.toEqual([]);
  });
});
