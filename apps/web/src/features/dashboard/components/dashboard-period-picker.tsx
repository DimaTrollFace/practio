import clsx from 'clsx';
import { Select, type SelectOption } from '@/shared/components/select';
import { useTranslate } from '@/shared/i18n';
import type { DashboardPeriod } from '../constants/dashboard-period';
import { useSourcePeriods } from '../hooks/use-source-periods';
import styles from './dashboard-period-picker.module.scss';

interface DashboardPeriodPickerProps {
  value: DashboardPeriod;
  onChange: (period: DashboardPeriod) => void;
  className?: string;
}

/** Picks the dashboard's period from the presets. */
export function DashboardPeriodPicker({
  value,
  onChange,
  className,
}: DashboardPeriodPickerProps) {
  const { t } = useTranslate();

  const sourcePeriods = useSourcePeriods();

  return (
    // The select fills its parent: the wrapper sets the width.
    <div className={clsx(styles.root, className)}>
      <Select<SelectOption<DashboardPeriod>, DashboardPeriod, false, true>
        value={value}
        options={sourcePeriods.data}
        onChange={(_event, next) => onChange(next)}
        disableClearable
        aria-label={t('dashboard-period')}
        data-testid="dashboard-period"
      />
    </div>
  );
}
