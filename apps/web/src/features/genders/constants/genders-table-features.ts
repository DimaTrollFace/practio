import {
  columnPinningFeature,
  columnSizingFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table';

// DataTable expects sorting; every column turns it off (use-genders-columns)
// because the API already returns the list sorted by title.
export const gendersTableFeatures = tableFeatures({
  rowSortingFeature,
  // Sizing gives pinned columns the numeric widths their offsets rely on.
  columnSizingFeature,
  columnPinningFeature,
});
