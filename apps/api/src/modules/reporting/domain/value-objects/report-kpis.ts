import { AppointmentStatus } from '@practio/appointments';
import { StatusCounts } from './status-counts';

// What a period adds up to, before any rate is taken.
export interface PeriodTotals {
  statusCounts: StatusCounts;
  newPatients: number;
  /** Minutes of appointments that hold their time. */
  bookedMinutes: number;
  /** Minutes the staff were scheduled to work. */
  workingMinutes: number;
}

// Rates are fractions from 0 to 1, null when there is nothing to divide by.
export interface ReportKpis {
  /** Every appointment except cancelled ones. */
  appointments: number;
  completed: number;
  /** No-shows out of the visits that were due: completed plus no-show. */
  noShowRate: number | null;
  /** Cancelled out of every appointment. */
  cancellationRate: number | null;
  newPatients: number;
  /** Booked minutes out of working minutes; above 1 when overbooked. */
  utilization: number | null;
}

function divide({
  part,
  whole,
}: {
  part: number;
  whole: number;
}): number | null {
  if (whole === 0) return null;

  return part / whole;
}

export function computeReportKpis(totals: PeriodTotals): ReportKpis {
  const { statusCounts } = totals;
  const all = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0,
  );
  const cancelled = statusCounts[AppointmentStatus.Cancelled];
  const completed = statusCounts[AppointmentStatus.Completed];
  const noShow = statusCounts[AppointmentStatus.NoShow];
  const appointments = all - cancelled;
  const noShowRate = divide({ part: noShow, whole: completed + noShow });
  const cancellationRate = divide({ part: cancelled, whole: all });
  const utilization = divide({
    part: totals.bookedMinutes,
    whole: totals.workingMinutes,
  });

  return {
    appointments,
    completed,
    noShowRate,
    cancellationRate,
    newPatients: totals.newPatients,
    utilization,
  };
}
