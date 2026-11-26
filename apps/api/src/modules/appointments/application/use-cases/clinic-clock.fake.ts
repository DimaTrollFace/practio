import { type ClinicMoment } from '@practio/dates';
import { ClinicClock } from '../ports/out/clinic-clock';

// A clock that stays where it is set. It starts before any test date, so
// nothing is in the past unless a test says so, yet within the booking
// horizon of the 2026 test dates.
export class FakeClinicClock implements ClinicClock {
  constructor(
    private moment: ClinicMoment = { date: '2026-01-01', minutes: 0 },
  ) {}

  set(moment: ClinicMoment): this {
    this.moment = moment;

    return this;
  }

  async now(): Promise<ClinicMoment> {
    return { ...this.moment };
  }
}
