import {
  columnPinningFeature,
  columnSizingFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table';

// No sorted or paginated row model: the server sorts and pages, and the
// table renders the page it is given (manualSorting in use-employees-table).
export const employeesTableFeatures = tableFeatures({
  rowSortingFeature,
  // Sizing gives pinned columns the numeric widths their offsets rely on.
  columnSizingFeature,
  columnPinningFeature,
});
