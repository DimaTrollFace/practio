import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateWorkingSlotRequestDto } from './create-working-slot.request.dto';

// Which field failed, not the library's wording.
async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(
    plainToInstance(CreateWorkingSlotRequestDto, {
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '18:00',
      ...body,
    }),
  );
  return errors.map((error) => error.property);
}

describe('CreateWorkingSlotRequestDto', () => {
  it('accepts a valid slot', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
    await expect(
      invalidFields({ dayOfWeek: 7, startTime: '00:00', endTime: '23:59' }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['day 0', { dayOfWeek: 0 }, 'dayOfWeek'],
    ['day 8', { dayOfWeek: 8 }, 'dayOfWeek'],
    ['a day as text', { dayOfWeek: '1' }, 'dayOfWeek'],
    ['24:00', { endTime: '24:00' }, 'endTime'],
    ['a time without padding', { startTime: '9:00' }, 'startTime'],
    ['a time with seconds', { startTime: '09:00:00' }, 'startTime'],
  ])('rejects %s', async (_label, body, field) => {
    await expect(invalidFields(body)).resolves.toEqual([field]);
  });
});
