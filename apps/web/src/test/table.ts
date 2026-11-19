import { within } from '@testing-library/react';

/**
 * A column's header cell by column id (`data-column`, set by HeaderCell), so
 * a test survives columns being reordered. Scope it with `container`.
 */
export function columnHeader(
  id: string,
  container: HTMLElement = document.body,
): HTMLElement {
  const cell = within(container)
    .getAllByRole('columnheader')
    .find((candidate) => candidate.dataset.column === id);
  if (!cell) throw new Error(`No header cell for column "${id}"`);
  return cell;
}
