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
import { useSourceEmployees } from '@/entities/employee';
import { useCalendarWeek } from '../hooks/use-calendar-week';
import {
  type CalendarFilters,
  sortEmployeeIds,
} from '../utils/calendar-params';
import styles from './appointments-filters.module.scss';

// Edits the calendar's filters in a form and writes them to list-state on apply.
export function AppointmentsFilters() {
  const { t } = useTranslate();
  const { state, setFilters, resetFilters, isFiltered } =
    useListStateContext<CalendarFilters>();

  // Employees keep one order, so picking the same set again isn't a change.
  const applyValues = useCallback(
    (values: CalendarFilters) => {
      const employeeIds = sortEmployeeIds(values.employeeIds);

      setFilters({ ...values, employeeIds });
    },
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
  const getSelectProps = useFilterSelectProps<
    SelectOption<string>,
    string,
    true
  >(fieldShared);

  const { data: employees, isLoading: isEmployeesLoading } =
    useSourceEmployees();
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
          name="employeeIds"
          render={(renderProps) => {
            // Chips already say what is picked; the text is for none.
            const isAnyEmployee = renderProps.field.value.length > 0;
            const placeholder = isAnyEmployee
              ? undefined
              : t('calendar-employees-placeholder');

            return (
              <Select<SelectOption<string>, string, true>
                {...getSelectProps(renderProps)}
                multiple
                limitTags={2}
                options={employees}
                loading={isEmployeesLoading}
                placeholder={placeholder}
                size="small"
                data-testid="calendar-employees"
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
