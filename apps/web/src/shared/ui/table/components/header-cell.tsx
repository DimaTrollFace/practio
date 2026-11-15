import { TableCell, type TableCellProps } from '@mui/material';
import {
  FlexRender,
  type Header,
  type RowData,
  type TableFeatures,
} from '@tanstack/react-table';

export type HeaderCellProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
> = TableCellProps & {
  header: Header<TFeatures, TData, unknown>;
};

/** `<th>` for a TanStack header; renders the column's `header` template. */
export function HeaderCell<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({ header, children, ...props }: HeaderCellProps<TFeatures, TData>) {
  return (
    <TableCell colSpan={header.colSpan} {...props}>
      {header.isPlaceholder
        ? null
        : (children ?? <FlexRender header={header} />)}
    </TableCell>
  );
}
