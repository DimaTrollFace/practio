import type {
  Column,
  Column_ColumnPinning,
  Column_ColumnSizing,
  RowData,
  TableFeatures,
} from '@tanstack/react-table';
import type { CSSProperties } from 'react';

type PinnableColumn = Column_ColumnPinning & Column_ColumnSizing;

// The pinning and sizing APIs exist only when the table registers
// `columnPinningFeature` and `columnSizingFeature`; other tables skip pinning.
function asPinnable<TFeatures extends TableFeatures, TData extends RowData>(
  column: Column<TFeatures, TData, unknown>,
): PinnableColumn | null {
  const candidate = column as Partial<PinnableColumn>;
  const isPinningAvailable = typeof candidate.getIsPinned === 'function';
  const isSizingAvailable = typeof candidate.getAfter === 'function';
  const isPinnable = isPinningAvailable && isSizingAvailable;

  return isPinnable ? (column as unknown as PinnableColumn) : null;
}

/**
 * Sticky position and width for a pinned column's `<th>`/`<td>`. TanStack only
 * computes regions and offsets; the renderer owns the sticky CSS. The width is
 * fixed to `getSize()` so the offsets match what is rendered.
 */
export function pinnedCellProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
>(
  column: Column<TFeatures, TData, unknown>,
): { 'data-pinned'?: 'start' | 'end'; style?: CSSProperties } {
  const pinnable = asPinnable(column);
  const pinned = pinnable?.getIsPinned();
  if (!pinnable || !pinned) return {};

  const size = `${pinnable.getSize()}px`;

  return {
    'data-pinned': pinned,
    style: {
      position: 'sticky',
      insetInlineStart:
        pinned === 'start' ? `${pinnable.getStart('start')}px` : undefined,
      insetInlineEnd:
        pinned === 'end' ? `${pinnable.getAfter('end')}px` : undefined,
      width: size,
      minWidth: size,
      maxWidth: size,
    },
  };
}
