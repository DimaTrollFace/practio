import {
  checkIsDurationAllowed,
  checkIsOnTimeGrid,
} from './appointment-limits.js';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

describe('checkIsDurationAllowed', () => {
  it.each([
    ['5 minutes', at(9), at(9, 5)],
    ['8 hours', at(9), at(17)],
  ])('allows %s', (_label, start, end) => {
    expect(checkIsDurationAllowed({ start, end })).toBe(true);
  });

  it.each([
    ['4 minutes', at(9), at(9, 4)],
    ['8 hours and 5 minutes', at(9), at(17, 5)],
  ])('refuses %s', (_label, start, end) => {
    expect(checkIsDurationAllowed({ start, end })).toBe(false);
  });
});

describe('checkIsOnTimeGrid', () => {
  it('allows multiples of 5 minutes', () => {
    expect(checkIsOnTimeGrid({ start: at(9, 5), end: at(9, 35) })).toBe(true);
  });

  it.each([
    ['start', at(9, 3), at(9, 30)],
    ['end', at(9), at(9, 31)],
  ])('refuses an off-grid %s', (_label, start, end) => {
    expect(checkIsOnTimeGrid({ start, end })).toBe(false);
  });
});
