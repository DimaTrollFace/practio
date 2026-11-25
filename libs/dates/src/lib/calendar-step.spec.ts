import { describe, expect, it } from 'vitest';
import { CALENDAR_STEP_MINUTES } from './calendar-step.js';

describe('CALENDAR_STEP_MINUTES', () => {
  it.each(CALENDAR_STEP_MINUTES)('%d divides an hour', (step) => {
    const remainder = 60 % step;

    expect(remainder).toBe(0);
  });
});
