import {
  Select,
  useAutocompleteRemote,
  type SelectProps,
} from '@/shared/components/select';
import {
  useLazyPatientsSourceByIdsQuery,
  useLazyPatientsSourceQuery,
} from '../api/patient-api';
import type { PatientSource } from '../types/patient';
import { renderSelectPatientOption } from './select-patient-option';

// Supplied by useAutocompleteRemote, or fixed for patients.
type OwnedProps =
  | 'options'
  | 'loading'
  | 'open'
  | 'onOpen'
  | 'onClose'
  | 'onInputChange'
  | 'filterOptions'
  | 'getOptionValue'
  | 'getOptionLabel';

export type SelectPatientProps<
  Multiple extends boolean | undefined = false,
  DisableClearable extends boolean | undefined = false,
> = Omit<
  SelectProps<PatientSource, string, Multiple, DisableClearable>,
  OwnedProps
>;

const getPatientName = (patient: PatientSource) => patient.name;

/**
 * Picks patients by id, searching them on the server as the user types. A
 * preset value loads its patients by id, so their names show at once.
 */
export function SelectPatient<
  Multiple extends boolean | undefined = false,
  DisableClearable extends boolean | undefined = false,
>({ value, ...rest }: SelectPatientProps<Multiple, DisableClearable>) {
  const [searchPatients] = useLazyPatientsSourceQuery();
  const [loadPatients] = useLazyPatientsSourceByIdsQuery();

  const { autocompleteProps } = useAutocompleteRemote<
    PatientSource,
    Multiple extends true ? true : false
  >({
    // Select types its value through MUI generics the hook does not share.
    value: value as never,
    // `true`: a search or ids asked for again come from the cache.
    getSearchOptions: (input) => searchPatients(input, true).unwrap(),
    getValueOptions: (ids) => loadPatients(ids, true).unwrap(),
  });

  return (
    <Select<PatientSource, string, Multiple, DisableClearable>
      renderOption={renderSelectPatientOption}
      {...rest}
      {...autocompleteProps}
      value={value}
      getOptionLabel={getPatientName}
    />
  );
}
