import type { AutocompleteInputChangeReason } from '@mui/material';
import uniqBy from 'lodash/uniqBy';
import {
  type SyntheticEvent,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react';
import type { SelectOption, SelectOptionValue } from './select';

const DEFAULT_DELAY = 500;
// Joins the values into an effect key; ids never contain it.
const KEY_SEPARATOR = '\u0000';

export interface UseAutocompleteRemoteProps<
  Option,
  Multiple extends boolean = false,
  Value extends SelectOptionValue = string,
> {
  /** How long typing must pause before a search, in ms. 500 by default. */
  delay?: number;
  /** Options matching what the user typed; '' when the popup just opened. */
  getSearchOptions: (input: string) => Promise<Option[]>;
  /** Options for values not loaded yet, so a picked value shows its label. */
  getValueOptions?: (values: Value[]) => Promise<Option[]>;
  /** The select's current value. */
  value?: (Multiple extends true ? Value[] : Value) | null;
  /** The option's value; `option.id` by default, as in `Select`. */
  getOptionValue?: (option: Option) => Value;
}

export interface AutocompleteRemoteProps<Option> {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onInputChange: (
    event: SyntheticEvent,
    value: string,
    reason: AutocompleteInputChangeReason,
  ) => void;
  options: Option[];
  loading: boolean;
  filterOptions: (options: Option[]) => Option[];
}

const getDefaultOptionValue = <Option, Value>(option: Option) =>
  (option as SelectOption).id as Value;

// The server already filtered the options by the search.
const keepAll = <Option>(options: Option[]) => options;

/**
 * Options for a `Select` that loads them from the server: it searches when
 * the popup opens and as the user types, and loads the options of the current
 * value so its label shows before any search finds it.
 *
 * The callbacks may be inline arrows: the latest ones are always called, and
 * a new one alone starts no request.
 *
 * @example
 * const { autocompleteProps } = useAutocompleteRemote({
 *   value: field.value,
 *   getSearchOptions: (input) => searchPatients(input),
 *   getValueOptions: (ids) => loadPatients(ids),
 * });
 *
 * return <Select {...fieldProps} {...autocompleteProps} />;
 */
export function useAutocompleteRemote<
  Option,
  Multiple extends boolean = false,
  Value extends SelectOptionValue = string,
>({
  delay = DEFAULT_DELAY,
  getSearchOptions,
  getValueOptions,
  value,
  getOptionValue = getDefaultOptionValue,
}: UseAutocompleteRemoteProps<Option, Multiple, Value>): {
  autocompleteProps: AutocompleteRemoteProps<Option>;
} {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [searchOptions, setSearchOptions] = useState<Option[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [valueOptions, setValueOptions] = useState<Option[]>([]);
  const [isValueLoading, setIsValueLoading] = useState(false);

  const values = useMemo((): Value[] => {
    if (value === undefined || value === null) return [];
    if (Array.isArray(value)) return value;

    return [value as Value];
  }, [value]);
  // A new array with the same values is the same value.
  const valuesKey = values.join(KEY_SEPARATOR);
  const isValueLookupAvailable = getValueOptions !== undefined;

  const search = useEffectEvent((input: string) => getSearchOptions(input));

  // The value's options: the ones already known, plus the missing ones from
  // the server. A pick from the search list needs no request.
  const loadValueOptions = useEffectEvent(() => {
    const known = uniqBy([...valueOptions, ...searchOptions], getOptionValue);
    const found = known.filter((option) =>
      values.includes(getOptionValue(option)),
    );
    const foundValues = found.map(getOptionValue);
    const missing = values.filter((item) => !foundValues.includes(item));

    return { found, missing };
  });
  const fetchValueOptions = useEffectEvent((missing: Value[]) =>
    getValueOptions ? getValueOptions(missing) : Promise.resolve([]),
  );

  // Searches once typing pauses: a new keystroke, closing or unmounting
  // cancels the wait, and a late answer to an older search is dropped.
  useEffect(() => {
    if (!isOpen) return;

    let isActive = true;
    setIsSearchLoading(true);

    const timer = setTimeout(async () => {
      try {
        const options = await search(inputValue);
        if (isActive) {
          setSearchOptions(options);
        }
      } catch {
        if (isActive) {
          setSearchOptions([]);
        }
      } finally {
        if (isActive) {
          setIsSearchLoading(false);
        }
      }
    }, delay);

    return () => {
      isActive = false;
      clearTimeout(timer);
      setIsSearchLoading(false);
    };
    // Effect events are not dependencies; react-hooks 5 doesn't know useEffectEvent yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, inputValue, delay]);

  // Keeps the value's options, so its label stays after the search changes.
  useEffect(() => {
    const { found, missing } = loadValueOptions();
    setValueOptions(found);
    if (missing.length === 0 || !isValueLookupAvailable) return;

    let isActive = true;
    setIsValueLoading(true);

    fetchValueOptions(missing)
      .then((fetched) => {
        if (isActive) {
          setValueOptions([...found, ...fetched]);
        }
      })
      .catch(() => {
        // The value shows without a label until the next change.
      })
      .finally(() => {
        if (isActive) {
          setIsValueLoading(false);
        }
      });

    return () => {
      isActive = false;
      setIsValueLoading(false);
    };
    // Effect events are not dependencies; react-hooks 5 doesn't know useEffectEvent yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valuesKey, isValueLookupAvailable]);

  const onOpen = useCallback(() => setIsOpen(true), []);
  // The next opening searches from scratch, not for the last typed text.
  const onClose = useCallback(() => {
    setIsOpen(false);
    setInputValue('');
  }, []);
  const onInputChange = useCallback(
    (
      _event: SyntheticEvent,
      nextValue: string,
      reason: AutocompleteInputChangeReason,
    ) => {
      // Picking an option writes its label in the field: not a search.
      if (reason === 'input') {
        setInputValue(nextValue);
      }
      if (reason === 'clear') {
        setInputValue('');
      }
    },
    [],
  );

  // The value's options first, then the search results, each once.
  const options = useMemo(
    () => uniqBy([...valueOptions, ...searchOptions], getOptionValue),
    [valueOptions, searchOptions, getOptionValue],
  );
  const isLoading = isSearchLoading || isValueLoading;

  // Stable while nothing changes: `Select` is memoized.
  const autocompleteProps = useMemo(
    (): AutocompleteRemoteProps<Option> => ({
      open: isOpen,
      onOpen,
      onClose,
      onInputChange,
      options,
      loading: isLoading,
      filterOptions: keepAll,
    }),
    [isOpen, onOpen, onClose, onInputChange, options, isLoading],
  );

  return { autocompleteProps };
}
