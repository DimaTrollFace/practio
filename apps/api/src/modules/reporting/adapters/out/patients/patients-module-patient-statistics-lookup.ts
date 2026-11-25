import { Injectable } from '@nestjs/common';
import { PatientsService } from '../../../../patients/patients.service';
import {
  DailyCount,
  PatientStatisticsLookup,
} from '../../../application/ports/out/patient-statistics-lookup';
import { ReportPeriod } from '../../../domain/value-objects/report-period';

@Injectable()
export class PatientsModulePatientStatisticsLookup
  implements PatientStatisticsLookup
{
  constructor(private readonly patientsService: PatientsService) {}

  async countCreatedByDay(period: ReportPeriod): Promise<DailyCount[]> {
    return this.patientsService.countCreatedByDay(period);
  }
}
