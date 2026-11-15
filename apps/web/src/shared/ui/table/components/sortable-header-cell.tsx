import { TableSortLabel } from '@mui/material';
import {
  FlexRender,
  type Column,
  type Column_RowSorting,
  type RowData,
  type rowSortingFeature,
  type TableFeatures,
} from '@tanstack/react-table';
import { HeaderCell, type HeaderCellProps } from './header-cell';

/** Feature sets that register `rowSortingFeature`. */
export type SortingFeatures = TableFeatures & {
  rowSortingFeature: typeof rowSortingFeature;
};

// TanStack can't resolve feature APIs for a generic feature set, so this
// narrows the column type. It's safe: `SortingFeatures` requires sorting.
function sortable<TFeatures extends SortingFeatures, TData extends RowData>(
  column: Column<TFeatures, TData, unknown>,
) {
  return column as Column<TFeatures, TData, unknown> &
    Column_RowSorting<TFeatures, TData>;
}

/** `<th>` with a sort toggle; renders a plain header when the column can't sort. */
export function SortableHeaderCell<
  TFeatures extends SortingFeatures,
  TData extends RowData,
>({ header, ...props }: HeaderCellProps<TFeatures, TData>) {
  const column = sortable(header.column);

  if (header.isPlaceholder || !column.getCanSort()) {
    return <HeaderCell header={header} {...props} />;
  }

  const sorted = column.getIsSorted();

  return (
    <HeaderCell header={header} sortDirection={sorted} {...props}>
      <TableSortLabel
        active={!!sorted}
        direction={sorted || 'asc'}
        onClick={column.getToggleSortingHandler()}
      >
        <FlexRender header={header} />
      </TableSortLabel>
    </HeaderCell>
  );
}
