// Stable codes clients switch on. Messages are for people and may change.
export const REPORTING_ERROR_CODES = ['INVALID_REPORT_PERIOD'] as const;

export type ReportingErrorCode = (typeof REPORTING_ERROR_CODES)[number];
