import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateWorkingSlotOverrideRequestDto } from './create-working-slot-override.request.dto';

// Which field failed, not the library's wording.
async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(
    plainToInstance(CreateWorkingSlotOverrideRequestDto, {
      date: '2026-11-21',
      startTime: '10:00',
      endTime: '14:00',
      ...body,
    }),
  );
  return errors.map((error) => error.property);
}

describe('CreateWorkingSlotOverrideRequestDto', () => {
  it('accepts a valid override', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
    await expect(
      invalidFields({
        date: '2028-02-29',
        startTime: '00:00',
        endTime: '23:59',
      }),
    ).resolves.toEqual([]);
    await expect(invalidFields({ date: '0026-01-01' })).resolves.toEqual([]);
  });

  it.each([
    ['a day that does not exist', { date: '2026-02-30' }, 'date'],
    ['a date without padding', { date: '2026-1-5' }, 'date'],
    ['a date with a time', { date: '2026-11-21T10:00:00Z' }, 'date'],
    ['a date as a number', { date: 20261121 }, 'date'],
    ['year 0', { date: '0000-01-01' }, 'date'],
    ['24:00', { endTime: '24:00' }, 'endTime'],
    ['a time without padding', { startTime: '9:00' }, 'startTime'],
    ['a time with seconds', { startTime: '09:00:00' }, 'startTime'],
  ])('rejects %s', async (_label, body, field) => {
    await expect(invalidFields(body)).resolves.toEqual([field]);
  });
});
