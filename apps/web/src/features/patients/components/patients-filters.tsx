import { Grid } from '@mui/material';
import { useMemo } from 'react';
import { Controller } from 'react-hook-form';
import { useSourceGenders } from '@/entities/gender';
import {
  useFilterForm,
  useFilterInputProps,
  useFilterSelectProps,
} from '@/shared/hooks/use-filter-form';
import { useTranslate } from '@/shared/i18n';
import { useListStateContext } from '@/shared/hooks/list-state';
import { FilterPanel } from '@/shared/components/filter-panel';
import { Input } from '@/shared/components/input';
import { Select } from '@/shared/components/select';
import type { PatientsListFilters } from '../utils/patients-list-params';

interface Props {
  /** Disables the panel while the list is loading. */
  isLoading?: boolean;
}

// Edits the filters in a form and writes them to list-state on apply.
export function PatientsFilters({ isLoading = false }: Props) {
  const { t } = useTranslate();
  const { state, setFilters, resetFilters, isFiltered } =
    useListStateContext<PatientsListFilters>();

  // The form resets whenever the applied filters change (e.g. Clear or the URL).
  const {
    control,
    applyFilters,
    reset,
    formState: { isDirty },
  } = useFilterForm<PatientsListFilters>({
    defaultValues: state.filters,
    onApply: setFilters,
  });

  // Typed but not applied yet counts too, so Clear can drop the draft.
  const isClearable = isFiltered || isDirty;

  const clearFilters = () => {
    reset();
    resetFilters();
  };

  const fieldShared = useMemo(() => ({ applyFilters }), [applyFilters]);
  const getInputProps = useFilterInputProps(fieldShared);
  const getSelectProps = useFilterSelectProps(fieldShared);

  // Genders already have the { id, title } shape the select reads.
  const { data: genders, isLoading: isGendersLoading } = useSourceGenders();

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
                {...getInputProps(renderProps, { isLabelTranslated: false })}
                readOnly={isLoading}
                // The field name gives `search-placeholder`; this list has its own text.
                placeholder={t('patients-search-placeholder')}
                size="small"
                data-testid="patients-search"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Controller
            control={control}
            name="gender"
            render={(renderProps) => (
              <Select
                {...getSelectProps(renderProps)}
                readOnly={isLoading}
                options={genders}
                loading={isGendersLoading}
                size="small"
                data-testid="patients-gender"
              />
            )}
          />
        </Grid>
      </Grid>
    </FilterPanel>
  );
}
