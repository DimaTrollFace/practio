import type { SelectOption } from '@/shared/components/select';

/**
 * Every IANA time zone the browser knows, sorted. Some browsers leave UTC out
 * of the list, but the API accepts it, so it is added.
 */
export const TIME_ZONES: readonly string[] = [
  ...new Set([...Intl.supportedValuesOf('timeZone'), 'UTC']),
].sort();

// Zone ids are not translated, so the options are built once.
const TIME_ZONE_OPTIONS: SelectOption<string>[] = TIME_ZONES.map((zone) => ({
  id: zone,
  title: zone,
}));

/** Every time zone as a select option, titled by its IANA id. */
export function useSourceTimezones(): { data: SelectOption<string>[] } {
  return { data: TIME_ZONE_OPTIONS };
}
