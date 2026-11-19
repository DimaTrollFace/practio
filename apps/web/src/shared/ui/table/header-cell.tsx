import { TableCell, type TableCellProps } from '@mui/material';
import {
  FlexRender,
  type Header,
  type RowData,
  type TableFeatures,
} from '@tanstack/react-table';
import { pinnedCellProps } from './pinned-cell-props';

export type HeaderCellProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
> = TableCellProps & {
  header: Header<TFeatures, TData, unknown>;
};

/** `<th>` for a TanStack header; renders the column's `header` template and sticks when pinned. */
export function HeaderCell<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({ header, children, ...props }: HeaderCellProps<TFeatures, TData>) {
  return (
    <TableCell
      colSpan={header.colSpan}
      // Lets tests and styles find a column by id, not by position.
      data-column={header.column.id}
      {...pinnedCellProps(header.column)}
      {...props}
    >
      {header.isPlaceholder
        ? null
        : (children ?? <FlexRender header={header} />)}
    </TableCell>
  );
}
