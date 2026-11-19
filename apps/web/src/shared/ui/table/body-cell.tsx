import { TableCell, type TableCellProps } from '@mui/material';
import {
  FlexRender,
  type Cell,
  type RowData,
  type TableFeatures,
} from '@tanstack/react-table';
import { pinnedCellProps } from './pinned-cell-props';

export type BodyCellProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
> = TableCellProps & {
  cell: Cell<TFeatures, TData, unknown>;
};

/** `<td>` for a TanStack cell; renders the column's `cell` template and sticks when pinned. */
export function BodyCell<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({ cell, children, ...props }: BodyCellProps<TFeatures, TData>) {
  return (
    <TableCell
      data-column={cell.column.id}
      {...pinnedCellProps(cell.column)}
      {...props}
    >
      {children ?? <FlexRender cell={cell} />}
    </TableCell>
  );
}
