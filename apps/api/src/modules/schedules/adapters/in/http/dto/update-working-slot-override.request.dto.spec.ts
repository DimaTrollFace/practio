import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdateWorkingSlotOverrideRequestDto } from './update-working-slot-override.request.dto';

// Which field failed, not the library's wording.
async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(
    plainToInstance(UpdateWorkingSlotOverrideRequestDto, body),
  );
  return errors.map((error) => error.property);
}

describe('UpdateWorkingSlotOverrideRequestDto', () => {
  it('accepts an empty body and a partial one', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
    await expect(invalidFields({ startTime: '09:00' })).resolves.toEqual([]);
  });

  it.each(['date', 'startTime', 'endTime'])(
    'rejects %s: null',
    async (field) => {
      await expect(invalidFields({ [field]: null })).resolves.toEqual([field]);
    },
  );
});
