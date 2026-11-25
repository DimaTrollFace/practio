import { CALENDAR_STEP_MINUTES } from '@practio/dates';
import { ValidationError } from 'yup';
import { describe, expect, it } from 'vitest';
import { clinicSettingsInputSchema } from './clinic-settings-input';

const valid = {
  title: 'Practio Clinic',
  description: 'Family clinic in Kyiv.',
  timeZone: 'Europe/Warsaw',
  calendarStartTime: '08:00',
  calendarEndTime: '20:00',
  calendarStepMinutes: 30,
};

async function invalidPaths(values: Record<string, unknown>) {
  try {
    await clinicSettingsInputSchema.validate(values, { abortEarly: false });
    return [];
  } catch (error) {
    // A field that breaks two rules is listed once.
    return [
      ...new Set((error as ValidationError).inner.map((inner) => inner.path)),
    ];
  }
}

describe('clinicSettingsInputSchema', () => {
  it('trims the title and description', async () => {
    await expect(
      clinicSettingsInputSchema.validate({
        ...valid,
        title: ' Practio Clinic ',
        description: ' Family clinic in Kyiv. ',
      }),
    ).resolves.toEqual(valid);
  });

  it('accepts an empty description', async () => {
    await expect(invalidPaths({ ...valid, description: '' })).resolves.toEqual(
      [],
    );
  });

  it.each([
    [{ title: '' }, ['title']],
    [{ title: '   ' }, ['title']],
    [{ title: 'x'.repeat(101) }, ['title']],
    [{ description: 'x'.repeat(301) }, ['description']],
    [{ timeZone: '' }, ['timeZone']],
    [{ timeZone: 'Mars/Olympus' }, ['timeZone']],
    [{ calendarStartTime: '' }, ['calendarStartTime']],
    [{ calendarStartTime: '8:00' }, ['calendarStartTime']],
    [{ calendarEndTime: '24:00' }, ['calendarEndTime']],
    [{ calendarEndTime: '08:00' }, ['calendarEndTime']],
    [{ calendarEndTime: '07:00' }, ['calendarEndTime']],
    [{ calendarStepMinutes: 7 }, ['calendarStepMinutes']],
    [{ calendarStepMinutes: null }, ['calendarStepMinutes']],
  ])('rejects %j', async (change, paths) => {
    await expect(invalidPaths({ ...valid, ...change })).resolves.toEqual(paths);
  });

  it.each(CALENDAR_STEP_MINUTES)(
    'accepts a calendar step of %d minutes',
    async (calendarStepMinutes) => {
      await expect(
        invalidPaths({ ...valid, calendarStepMinutes }),
      ).resolves.toEqual([]);
    },
  );

  it('waits for a complete start before comparing the end', async () => {
    await expect(
      invalidPaths({
        ...valid,
        calendarStartTime: '',
        calendarEndTime: '07:00',
      }),
    ).resolves.toEqual(['calendarStartTime']);
  });
});
