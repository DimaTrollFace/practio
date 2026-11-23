import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateAppointmentRequestDto } from './create-appointment.request.dto';

const VALID = {
  patientId: '22222222-2222-4222-8222-222222222222',
  employeeId: '11111111-1111-4111-8111-111111111111',
  date: '2026-11-23',
  startTime: '10:00',
  endTime: '10:30',
};

function toDto(body: Record<string, unknown>) {
  return plainToInstance(CreateAppointmentRequestDto, { ...VALID, ...body });
}

// Which field failed, not the library's wording.
async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(toDto(body));
  return errors.map((error) => error.property);
}

describe('CreateAppointmentRequestDto', () => {
  it('accepts the required fields alone', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
  });

  it('accepts every status and the optional details', async () => {
    await expect(
      invalidFields({
        status: 'no-show',
        reason: 'Back pain',
        notes: 'x'.repeat(2000),
        cancellationReason: null,
      }),
    ).resolves.toEqual([]);
  });

  it('stores blank details as null', () => {
    expect(toDto({ reason: '   ', notes: ' Second visit ' })).toMatchObject({
      reason: null,
      notes: 'Second visit',
    });
  });

  it.each([
    ['a patient id that is not a UUID', { patientId: 'patient' }, 'patientId'],
    ['no employee id', { employeeId: undefined }, 'employeeId'],
    ['a day that does not exist', { date: '2026-02-30' }, 'date'],
    ['a time with seconds', { startTime: '10:00:00' }, 'startTime'],
    ['24:00', { endTime: '24:00' }, 'endTime'],
    ['an unknown status', { status: 'lost' }, 'status'],
    ['a null status', { status: null }, 'status'],
    ['a reason too long', { reason: 'x'.repeat(501) }, 'reason'],
    ['notes too long', { notes: 'x'.repeat(2001) }, 'notes'],
  ])('rejects %s', async (_label, body, field) => {
    await expect(invalidFields(body)).resolves.toEqual([field]);
  });
});
