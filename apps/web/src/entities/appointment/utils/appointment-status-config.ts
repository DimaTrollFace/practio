import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import DoDisturbRoundedIcon from '@mui/icons-material/DoDisturbRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import EventRoundedIcon from '@mui/icons-material/EventRounded';
import HowToRegRoundedIcon from '@mui/icons-material/HowToRegRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import { alpha, type SvgIconProps } from '@mui/material';
import { AppointmentStatus, isAppointmentStatus } from '@practio/appointments';
import type { ComponentType } from 'react';

/**
 * How a status looks and what it is called: its icon, an accent color, a tint
 * for backgrounds and the translation key of its name. The one source for the
 * calendar, the status select and the dashboard charts.
 */
export interface AppointmentStatusConfig {
  mainColor: string;
  lightColor: string;
  labelKey: string;
  Icon: ComponentType<SvgIconProps>;
}

type AppointmentStatusConfigInput = Omit<AppointmentStatusConfig, 'lightColor'>;

const createConfig = ({
  mainColor,
  labelKey,
  Icon,
}: AppointmentStatusConfigInput): AppointmentStatusConfig => {
  const lightColor = alpha(mainColor, 0.12);

  return { mainColor, lightColor, labelKey, Icon };
};

const APPOINTMENT_STATUS_CONFIG: Record<
  AppointmentStatus,
  AppointmentStatusConfig
> = {
  [AppointmentStatus.Scheduled]: createConfig({
    mainColor: '#00bfe5',
    labelKey: 'appointment-status-scheduled',
    Icon: EventRoundedIcon,
  }),
  [AppointmentStatus.Confirmed]: createConfig({
    mainColor: '#85bf25',
    labelKey: 'appointment-status-confirmed',
    Icon: DoneAllRoundedIcon,
  }),
  [AppointmentStatus.Arrived]: createConfig({
    mainColor: '#ffa500',
    labelKey: 'appointment-status-arrived',
    Icon: HowToRegRoundedIcon,
  }),
  [AppointmentStatus.Completed]: createConfig({
    mainColor: '#5d861a',
    labelKey: 'appointment-status-completed',
    Icon: TaskAltRoundedIcon,
  }),
  [AppointmentStatus.Cancelled]: createConfig({
    mainColor: '#d32f2f',
    labelKey: 'appointment-status-cancelled',
    Icon: CancelRoundedIcon,
  }),
  [AppointmentStatus.NoShow]: createConfig({
    mainColor: '#ff2d37',
    labelKey: 'appointment-status-no-show',
    Icon: DoDisturbRoundedIcon,
  }),
};

/** A status from the API as a known one; an unknown one counts as Scheduled. */
export function toKnownAppointmentStatus(status: string): AppointmentStatus {
  if (isAppointmentStatus(status)) return status;

  return AppointmentStatus.Scheduled;
}

/** The look of a status; an unknown one looks like Scheduled. */
export function getAppointmentStatusConfig(
  status: string,
): AppointmentStatusConfig {
  const knownStatus = toKnownAppointmentStatus(status);

  return APPOINTMENT_STATUS_CONFIG[knownStatus];
}
