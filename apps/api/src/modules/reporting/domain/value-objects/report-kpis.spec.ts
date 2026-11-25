import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { computeReportKpis } from './report-kpis';
import { createStatusCounts } from './status-counts';

describe('computeReportKpis', () => {
  it('counts and divides the totals', () => {
    const statusCounts = {
      ...createStatusCounts(),
      [AppointmentStatus.Scheduled]: 3,
      [AppointmentStatus.Completed]: 6,
      [AppointmentStatus.NoShow]: 2,
      [AppointmentStatus.Cancelled]: 1,
    };

    const kpis = computeReportKpis({
      statusCounts,
      newPatients: 4,
      bookedMinutes: 300,
      workingMinutes: 600,
    });

    expect(kpis).toEqual({
      appointments: 11,
      completed: 6,
      noShowRate: 0.25,
      cancellationRate: 1 / 12,
      newPatients: 4,
      utilization: 0.5,
    });
  });

  it('gives null rates when there is nothing to divide by', () => {
    const kpis = computeReportKpis({
      statusCounts: createStatusCounts(),
      newPatients: 0,
      bookedMinutes: 0,
      workingMinutes: 0,
    });

    expect(kpis).toEqual({
      appointments: 0,
      completed: 0,
      noShowRate: null,
      cancellationRate: null,
      newPatients: 0,
      utilization: null,
    });
  });
});
