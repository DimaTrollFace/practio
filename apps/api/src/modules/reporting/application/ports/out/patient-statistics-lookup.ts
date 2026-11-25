import { ReportPeriod } from '../../../domain/value-objects/report-period';

export const PATIENT_STATISTICS_LOOKUP = Symbol('PATIENT_STATISTICS_LOOKUP');

export interface DailyCount {
  date: string;
  count: number;
}

export interface PatientStatisticsLookup {
  /** Patients added per clinic calendar day; days without any are left out. */
  countCreatedByDay(period: ReportPeriod): Promise<DailyCount[]>;
}
