import {
  columnPinningFeature,
  columnSizingFeature,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
} from '@tanstack/react-table';

// No pagination feature: the page passes one page of rows, paged by list-state.
export const employeesTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
  // Sizing gives pinned columns the numeric widths their offsets rely on.
  columnSizingFeature,
  columnPinningFeature,
});
