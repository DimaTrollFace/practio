import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import type { SvgIconProps } from '@mui/material';
import type { ComponentType } from 'react';
import type { ReportKpis } from '../types/report-overview';
import { KpiFormat } from '../utils/kpi-change';

export interface KpiDefinition {
  key: keyof ReportKpis;
  format: KpiFormat;
  /** Whether a rise is good news; it colors the change. */
  isHigherBetter: boolean;
  Icon: ComponentType<SvgIconProps>;
}

/** The dashboard's tiles, in order; labels are `dashboard-kpi-<key>`. */
export const KPI_DEFINITIONS: readonly KpiDefinition[] = [
  {
    key: 'appointments',
    format: KpiFormat.Count,
    isHigherBetter: true,
    Icon: EventNoteOutlinedIcon,
  },
  {
    key: 'completed',
    format: KpiFormat.Count,
    isHigherBetter: true,
    Icon: TaskAltOutlinedIcon,
  },
  {
    key: 'noShowRate',
    format: KpiFormat.Percent,
    isHigherBetter: false,
    Icon: PersonOffOutlinedIcon,
  },
  {
    key: 'cancellationRate',
    format: KpiFormat.Percent,
    isHigherBetter: false,
    Icon: CancelOutlinedIcon,
  },
  {
    key: 'newPatients',
    format: KpiFormat.Count,
    isHigherBetter: true,
    Icon: PersonAddAltOutlinedIcon,
  },
  {
    key: 'utilization',
    format: KpiFormat.Percent,
    isHigherBetter: true,
    Icon: SpeedOutlinedIcon,
  },
];
