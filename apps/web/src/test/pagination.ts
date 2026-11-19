import { screen, within } from '@testing-library/react';

/**
 * The pager's button for a page, found by its number rather than by MUI's
 * built-in English label ("Go to page 2").
 */
export function pageButton(page: number): HTMLElement {
  const button = within(screen.getByTestId('pagination-pages'))
    .getAllByRole('button')
    .find((candidate) => candidate.textContent === String(page));
  if (!button) throw new Error(`No pager button for page ${page}`);
  return button;
}
