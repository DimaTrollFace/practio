import { TableCell, type TableCellProps } from '@mui/material';
import {
  FlexRender,
  type Cell,
  type RowData,
  type TableFeatures,
} from '@tanstack/react-table';

export type BodyCellProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
> = TableCellProps & {
  cell: Cell<TFeatures, TData, unknown>;
};

/** `<td>` for a TanStack cell; renders the column's `cell` template. */
export function BodyCell<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({ cell, children, ...props }: BodyCellProps<TFeatures, TData>) {
  return (
    <TableCell {...props}>{children ?? <FlexRender cell={cell} />}</TableCell>
  );
}
