import { Injectable } from '@nestjs/common';
import { type ClinicMoment, dayjs } from '@practio/dates';
import { ClinicSettingsService } from '../../../../clinic-settings/clinic-settings.service';
import { ClinicClock } from '../../../application/ports/out/clinic-clock';

// Reads the zone on every call, so a changed setting applies at once.
@Injectable()
export class ClinicSettingsClinicClock implements ClinicClock {
  constructor(private readonly clinicSettings: ClinicSettingsService) {}

  async now(): Promise<ClinicMoment> {
    const { timeZone } = await this.clinicSettings.get();
    const moment = dayjs().tz(timeZone);

    return {
      date: moment.format('YYYY-MM-DD'),
      minutes: moment.hour() * 60 + moment.minute(),
    };
  }
}
