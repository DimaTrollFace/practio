import { createSelector } from '@reduxjs/toolkit';
import keyBy from 'lodash/keyBy';
import { useAppSelector } from '@/shared/store';
import { genderApi, useGendersQuery } from '../api/gender-api';
import type { Gender } from '../types/gender';

const NO_GENDERS: Gender[] = [];

// Built from the store, so the map is rebuilt only when the genders change
// and every caller gets the same object.
const selectGenders = createSelector(
  genderApi.endpoints.genders.select(),
  (result) => result.data ?? NO_GENDERS,
);
const selectGenderMap = createSelector(
  selectGenders,
  // An unknown id gives undefined.
  (genders): Record<string, Gender | undefined> => keyBy(genders, 'id'),
);

/** The genders list, its load state, and the genders by id. */
export function useSourceGenders() {
  const { data = NO_GENDERS, isLoading, isFetching } = useGendersQuery();
  const map = useAppSelector(selectGenderMap);

  return { data, isLoading, isFetching, map };
}
