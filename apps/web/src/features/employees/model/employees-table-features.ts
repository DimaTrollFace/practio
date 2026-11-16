import {
  columnPinningFeature,
  columnSizingFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
} from '@tanstack/react-table';

export const employeesTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
  // Client-side pages until the employees API pages on the server.
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  // Sizing gives pinned columns the numeric widths their offsets rely on.
  columnSizingFeature,
  columnPinningFeature,
});
