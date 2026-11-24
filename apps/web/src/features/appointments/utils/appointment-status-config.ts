import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import DoDisturbRoundedIcon from '@mui/icons-material/DoDisturbRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import EventRoundedIcon from '@mui/icons-material/EventRounded';
import HowToRegRoundedIcon from '@mui/icons-material/HowToRegRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import { alpha, type SvgIconProps } from '@mui/material';
import { AppointmentStatus, isAppointmentStatus } from '@practio/appointments';
import type { ComponentType } from 'react';

/** How a status looks: its icon, an accent color and a tint for backgrounds. */
export interface AppointmentStatusConfig {
  mainColor: string;
  lightColor: string;
  Icon: ComponentType<SvgIconProps>;
}

const createConfig = (
  mainColor: string,
  Icon: AppointmentStatusConfig['Icon'],
): AppointmentStatusConfig => ({
  mainColor,
  lightColor: alpha(mainColor, 0.12),
  Icon,
});

const APPOINTMENT_STATUS_CONFIG: Record<
  AppointmentStatus,
  AppointmentStatusConfig
> = {
  [AppointmentStatus.Scheduled]: createConfig('#00bfe5', EventRoundedIcon),
  [AppointmentStatus.Confirmed]: createConfig('#85bf25', DoneAllRoundedIcon),
  [AppointmentStatus.Arrived]: createConfig('#ffa500', HowToRegRoundedIcon),
  [AppointmentStatus.Completed]: createConfig('#5d861a', TaskAltRoundedIcon),
  [AppointmentStatus.Cancelled]: createConfig('#d32f2f', CancelRoundedIcon),
  [AppointmentStatus.NoShow]: createConfig('#ff2d37', DoDisturbRoundedIcon),
};

/** The look of a status; an unknown one looks like Scheduled. */
export function getAppointmentStatusConfig(
  status: string,
): AppointmentStatusConfig {
  return APPOINTMENT_STATUS_CONFIG[
    isAppointmentStatus(status) ? status : AppointmentStatus.Scheduled
  ];
}
