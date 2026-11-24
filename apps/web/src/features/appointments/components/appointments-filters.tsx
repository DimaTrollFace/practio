import type { Role } from '@practio/permissions';
import { useCallback, useMemo } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import {
  useFilterForm,
  useFilterInputProps,
  useFilterSelectProps,
} from '@/shared/hooks/use-filter-form';
import { useTranslate } from '@/shared/i18n';
import { useListStateContext } from '@/shared/hooks/list-state';
import { FilterPanel } from '@/shared/components/filter-panel';
import { Input } from '@/shared/components/input';
import { Select, type SelectOption } from '@/shared/components/select';
import { WeekPicker } from '@/shared/components/week-picker';
import { useSourceRoles } from '@/entities/employee';
import { useCalendarWeek } from '../hooks/use-calendar-week';
import { type CalendarFilters, sortRoles } from '../utils/calendar-params';
import styles from './appointments-filters.module.scss';

// Edits the calendar's filters in a form and writes them to list-state on apply.
export function AppointmentsFilters() {
  const { t } = useTranslate();
  const { state, setFilters, resetFilters, isFiltered } =
    useListStateContext<CalendarFilters>();

  // Roles keep one order, so picking the same set again isn't a change.
  const applyValues = useCallback(
    (values: CalendarFilters) =>
      setFilters({ ...values, roles: sortRoles(values.roles) }),
    [setFilters],
  );

  // The form resets whenever the applied filters change (e.g. Clear or the URL).
  const {
    control,
    applyFilters,
    reset,
    formState: { isDirty },
  } = useFilterForm<CalendarFilters>({
    defaultValues: state.filters,
    onApply: applyValues,
  });

  // Typed but not applied yet counts too, so Clear can drop the draft.
  const isClearable = isFiltered || isDirty;

  const clearFilters = () => {
    reset();
    resetFilters();
  };

  const fieldShared = useMemo(() => ({ applyFilters }), [applyFilters]);
  const getInputProps = useFilterInputProps(fieldShared);
  const getSelectProps = useFilterSelectProps<SelectOption<Role>, Role, true>(
    fieldShared,
  );

  const sourceRoles = useSourceRoles();
  const week = useCalendarWeek(useWatch({ control, name: 'week' }));

  return (
    <FilterPanel
      onClear={clearFilters}
      onApply={applyFilters}
      isClearable={isClearable}
    >
      <div className={styles.field}>
        <Controller
          control={control}
          name="search"
          render={(renderProps) => (
            <Input
              {...getInputProps(renderProps, { isLabelTranslated: false })}
              // The field name gives `search-placeholder`; the calendar has its own text.
              placeholder={t('calendar-search-placeholder')}
              size="small"
              data-testid="calendar-search"
            />
          )}
        />
      </div>
      <div className={styles.field}>
        <Controller
          control={control}
          name="roles"
          render={(renderProps) => {
            // Chips already say what is picked; the text is for none.
            const isAnyRole = renderProps.field.value.length > 0;
            const placeholder = isAnyRole ? undefined : t('role-placeholder');

            return (
              <Select<SelectOption<Role>, Role, true>
                {...getSelectProps(renderProps)}
                multiple
                limitTags={2}
                options={sourceRoles.data}
                placeholder={placeholder}
                size="small"
                data-testid="calendar-roles"
              />
            );
          }}
        />
      </div>
      <Controller
        control={control}
        name="week"
        render={({ field }) => (
          <WeekPicker
            value={week.anchor}
            onChange={(weekStart) => {
              field.onChange(week.toValue(weekStart));
              // A new week applies at once, as a picked option does.
              applyFilters();
            }}
          />
        )}
      />
    </FilterPanel>
  );
}
