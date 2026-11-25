import type { components } from '@/shared/api';

/** The dashboard's numbers for a period, as the API sends them. */
export type ReportOverview = components['schemas']['ReportOverviewResponseDto'];

export type ReportKpis = components['schemas']['ReportKpisResponseDto'];
