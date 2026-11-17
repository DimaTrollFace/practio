import { useMemo } from 'react';
import { Controller } from 'react-hook-form';
import { useFilterForm, useFilterInputProps } from '@/shared/form';
import { useListStateContext } from '@/shared/list-state';
import { FilterPanel, Input } from '@/shared/ui';
import type { EmployeesListFilters } from '../model/employees-list-params';
import { debounce } from 'lodash';

interface Props {
  /** Disables the panel while the list is loading. */
  isLoading?: boolean;
}

// Edits the filters in a form and writes them to list-state on apply.
export function EmployeesFilters({ isLoading = false }: Props) {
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

  const inputShared = useMemo(() => ({ applyFilters }), [applyFilters]);
  const getInputProps = useFilterInputProps(inputShared);

  return (
    <FilterPanel
      onClear={clearFilters}
      onApply={applyFilters}
      isLoading={isLoading}
      isClearable={isClearable}
    >
      <Controller
        control={control}
        name="search"
        render={(renderProps) => (
          <Input
            {...getInputProps(renderProps)}
            size="small"
            required={isLoading}
            data-testid="employees-search"
          />
        )}
      />
    </FilterPanel>
  );
}
