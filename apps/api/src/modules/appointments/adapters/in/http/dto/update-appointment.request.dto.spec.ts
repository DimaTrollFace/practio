import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdateAppointmentRequestDto } from './update-appointment.request.dto';

async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(
    plainToInstance(UpdateAppointmentRequestDto, body),
  );
  return errors.map((error) => error.property);
}

describe('UpdateAppointmentRequestDto', () => {
  it('accepts an empty body and a single field', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
    await expect(invalidFields({ status: 'arrived' })).resolves.toEqual([]);
  });

  it('accepts null for an optional detail', async () => {
    await expect(
      invalidFields({ reason: null, notes: null, cancellationReason: null }),
    ).resolves.toEqual([]);
  });

  it.each([
    'patientId',
    'employeeId',
    'date',
    'startTime',
    'endTime',
    'status',
  ])('rejects null for %s', async (field) => {
    await expect(invalidFields({ [field]: null })).resolves.toEqual([field]);
  });
});
