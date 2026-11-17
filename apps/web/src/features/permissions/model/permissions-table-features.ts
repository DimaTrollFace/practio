import {
  columnPinningFeature,
  columnSizingFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table';

// DataTable needs rowSortingFeature; every column turns sorting off, since the
// rows follow the Permission enum order. Pinning keeps the permission names in
// view while the role columns scroll on narrow screens.
export const permissionsTableFeatures = tableFeatures({
  rowSortingFeature,
  // Sizing gives pinned columns the numeric widths their offsets rely on.
  columnSizingFeature,
  columnPinningFeature,
});
