import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { PatientsByIdsQueryDto } from './patients-by-ids.query.dto';

const FIRST = '6f1c8a52-3b8e-4c2a-9f0e-2d4b7a1c5e90';
const SECOND = '0b7d2e4f-9a1c-4e3b-8d6f-5c2a1b0e9f87';

// One `ids=` arrives as a string, repeated ones as an array.
function toDto(query: Record<string, string | string[]>) {
  return plainToInstance(PatientsByIdsQueryDto, query);
}

async function invalidFields(query: Record<string, string | string[]>) {
  const errors = await validate(toDto(query));
  return errors.map((error) => error.property);
}

describe('PatientsByIdsQueryDto', () => {
  it('wraps a single id in an array', async () => {
    const dto = toDto({ ids: FIRST });

    expect(dto.ids).toEqual([FIRST]);
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('keeps repeated ids', async () => {
    const dto = toDto({ ids: [FIRST, SECOND] });

    expect(dto.ids).toEqual([FIRST, SECOND]);
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('accepts up to 100 ids', async () => {
    await expect(
      invalidFields({ ids: Array.from({ length: 100 }, () => FIRST) }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['no ids', {}],
    ['an empty list', { ids: [] }],
    ['a non-UUID', { ids: [FIRST, 'patient-1'] }],
    ['more than 100 ids', { ids: Array.from({ length: 101 }, () => FIRST) }],
  ])('rejects %s', async (_case, query) => {
    await expect(invalidFields(query)).resolves.toEqual(['ids']);
  });
});
