import { describe, expect, it } from 'vitest';
import { isDayOfWeek } from './day-of-week.js';

describe('isDayOfWeek', () => {
  it('accepts 1 to 7', () => {
    expect(isDayOfWeek(1)).toBe(true);
    expect(isDayOfWeek(7)).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isDayOfWeek(0)).toBe(false);
    expect(isDayOfWeek(8)).toBe(false);
    expect(isDayOfWeek('1')).toBe(false);
  });
});
