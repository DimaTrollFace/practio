import { CALENDAR_STEP_MINUTES } from '@practio/dates';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../clinic-settings.orm-entity';
import { UpdateClinicSettingsRequestDto } from './update-clinic-settings.request.dto';

function toDto(body: Record<string, unknown>): UpdateClinicSettingsRequestDto {
  return plainToInstance(UpdateClinicSettingsRequestDto, body);
}

async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(toDto(body));
  return errors.map((error) => error.property);
}

describe('UpdateClinicSettingsRequestDto', () => {
  it('accepts an empty body', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
  });

  it.each(['Europe/Kyiv', 'America/New_York', 'UTC'])(
    'accepts the IANA zone %s',
    async (timeZone) => {
      await expect(invalidFields({ timeZone })).resolves.toEqual([]);
    },
  );

  it('trims the time zone', () => {
    expect(toDto({ timeZone: ' Europe/Kyiv ' }).timeZone).toBe('Europe/Kyiv');
  });

  it.each(['Mars/Olympus', '', 42, null])(
    'rejects %j as a time zone',
    async (timeZone) => {
      await expect(invalidFields({ timeZone })).resolves.toEqual(['timeZone']);
    },
  );

  it('accepts every field at once', async () => {
    await expect(
      invalidFields({
        timeZone: 'Europe/Kyiv',
        title: 'Kyiv Clinic',
        description: 'Family clinic in Kyiv.',
        calendarStartTime: '08:00',
        calendarEndTime: '20:00',
        calendarStepMinutes: 30,
      }),
    ).resolves.toEqual([]);
  });

  it('trims the title and description', () => {
    expect(
      toDto({ title: ' Kyiv Clinic ', description: ' Family clinic. ' }),
    ).toMatchObject({ title: 'Kyiv Clinic', description: 'Family clinic.' });
  });

  it('accepts an empty description, which clears it', async () => {
    await expect(invalidFields({ description: '' })).resolves.toEqual([]);
  });

  it.each(['', '   ', 42, null, 'x'.repeat(TITLE_MAX_LENGTH + 1)])(
    'rejects %j as a title',
    async (title) => {
      await expect(invalidFields({ title })).resolves.toEqual(['title']);
    },
  );

  it.each([42, null, 'x'.repeat(DESCRIPTION_MAX_LENGTH + 1)])(
    'rejects %j as a description',
    async (description) => {
      await expect(invalidFields({ description })).resolves.toEqual([
        'description',
      ]);
    },
  );

  it.each(['00:00', '08:30', '23:59'])(
    'accepts %s as a calendar time',
    async (time) => {
      await expect(
        invalidFields({ calendarStartTime: time, calendarEndTime: time }),
      ).resolves.toEqual([]);
    },
  );

  it('trims the calendar times', () => {
    expect(
      toDto({ calendarStartTime: ' 08:00 ', calendarEndTime: ' 20:00 ' }),
    ).toMatchObject({ calendarStartTime: '08:00', calendarEndTime: '20:00' });
  });

  it.each(['8:00', '24:00', '08:00:00', '', 800, null])(
    'rejects %j as a calendar time',
    async (time) => {
      await expect(
        invalidFields({ calendarStartTime: time, calendarEndTime: time }),
      ).resolves.toEqual(['calendarStartTime', 'calendarEndTime']);
    },
  );

  it.each<number>(CALENDAR_STEP_MINUTES)(
    'accepts %d as a calendar step',
    async (calendarStepMinutes) => {
      await expect(invalidFields({ calendarStepMinutes })).resolves.toEqual([]);
    },
  );

  it.each([0, 7, 45, 120, 30.5, '30', null])(
    'rejects %j as a calendar step',
    async (calendarStepMinutes) => {
      await expect(invalidFields({ calendarStepMinutes })).resolves.toEqual([
        'calendarStepMinutes',
      ]);
    },
  );
});
