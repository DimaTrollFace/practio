import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { SearchPatientsSourceQueryDto } from './search-patients-source.query.dto';

// Query params always arrive as strings, as the ValidationPipe receives them.
function toDto(query: Record<string, string>): SearchPatientsSourceQueryDto {
  return plainToInstance(SearchPatientsSourceQueryDto, query);
}

async function invalidFields(query: Record<string, string>) {
  const errors = await validate(toDto(query));
  return errors.map((error) => error.property);
}

describe('SearchPatientsSourceQueryDto', () => {
  it('fills the default limit for an empty query', async () => {
    const dto = toDto({});

    expect(dto.limit).toBe(20);
    expect(dto.search).toBeUndefined();
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('turns a numeric limit into a number', () => {
    expect(toDto({ limit: '50' }).limit).toBe(50);
  });

  it('trims the search and collapses its whitespace', () => {
    expect(toDto({ search: '  Ada \t  Lovelace ' }).search).toBe(
      'Ada Lovelace',
    );
  });

  it.each([
    ['limit', '0'],
    ['limit', '101'],
    ['search', 'a'.repeat(101)],
  ])('rejects %s=%s', async (field, value) => {
    await expect(invalidFields({ [field]: value })).resolves.toEqual([field]);
  });
});
