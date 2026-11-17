import { useMemo } from 'react';
import { Controller } from 'react-hook-form';
import {
  useFilterForm,
  useFilterInputProps,
  useFilterSelectProps,
} from '@/shared/form';
import { useTranslate } from '@/shared/i18n';
import { useListStateContext } from '@/shared/list-state';
import { useSourceRoles } from '@/shared/sources';
import { FilterPanel, Input, Select } from '@/shared/ui';
import type { EmployeesListFilters } from '../model/employees-list-params';
import debounce from 'lodash/debounce';
import { Grid } from '@mui/material';

interface Props {
  /** Disables the panel while the list is loading. */
  isLoading?: boolean;
}

// Edits the filters in a form and writes them to list-state on apply.
export function EmployeesFilters({ isLoading = false }: Props) {
  const { t } = useTranslate();
  const { state, setFilters, resetFilters, hasFilters } =
    useListStateContext<EmployeesListFilters>();

  const onApply = useMemo(() => {
    return debounce(setFilters, 1000, { leading: true });
  }, [setFilters]);

  // The form resets whenever the applied filters change (e.g. Clear or the URL).
  const {
    control,
    applyFilters,
    reset,
    formState: { isDirty },
  } = useFilterForm<EmployeesListFilters>({
    defaultValues: state.filters,
    onApply,
  });

  // Typed but not applied yet counts too, so Clear can drop the draft.
  const isClearable = hasFilters || isDirty;

  const clearFilters = () => {
    reset();
    resetFilters();
  };

  const fieldShared = useMemo(() => ({ applyFilters }), [applyFilters]);
  const getInputProps = useFilterInputProps(fieldShared);
  const getSelectProps = useFilterSelectProps(fieldShared);

  const sourceRoles = useSourceRoles();

  return (
    <FilterPanel
      onClear={clearFilters}
      onApply={applyFilters}
      isLoading={isLoading}
      isClearable={isClearable}
    >
      <Grid container spacing={2} sx={{ flex: { xs: 0, sm: 1 } }}>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Controller
            control={control}
            name="search"
            render={(renderProps) => (
              <Input
                {...getInputProps(renderProps, { translateLabel: false })}
                readOnly={isLoading}
                // The field name gives `search-placeholder`; this list has its own text.
                placeholder={t('employees-search-placeholder')}
                size="small"
                required={isLoading}
                data-testid="employees-search"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Controller
            control={control}
            name="role"
            render={(renderProps) => (
              <Select
                {...getSelectProps(renderProps)}
                readOnly={isLoading}
                options={sourceRoles.data}
                size="small"
                data-testid="employees-role"
              />
            )}
          />
        </Grid>
      </Grid>
    </FilterPanel>
  );
}
