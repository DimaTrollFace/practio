import { AppointmentStatus } from '@practio/appointments';

/**
 * Status colors for charts, from the dataviz reference palette. Not the
 * calendar's status colors: those fail colorblind separation as chart
 * series (cancelled and completed look alike to deutans, the two reds look
 * alike to everyone). Checked with the dataviz validator on the light surface
 * in this order, which is also the stack order; keep both together.
 */
export const STATUS_CHART_COLORS: Record<AppointmentStatus, string> = {
  [AppointmentStatus.Scheduled]: '#2a78d6',
  [AppointmentStatus.Confirmed]: '#1baf7a',
  [AppointmentStatus.Arrived]: '#eda100',
  [AppointmentStatus.Completed]: '#008300',
  [AppointmentStatus.Cancelled]: '#6250d6',
  [AppointmentStatus.NoShow]: '#e34948',
};
