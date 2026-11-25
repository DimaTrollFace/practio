import { ReportingErrorCode } from './reporting-error-code';

export class InvalidReportPeriodError extends Error {
  readonly code: ReportingErrorCode = 'INVALID_REPORT_PERIOD';

  constructor(maxDays: number) {
    super(
      `The period must start on or before its end and span at most ${maxDays} days.`,
    );
    this.name = 'InvalidReportPeriodError';
  }
}
