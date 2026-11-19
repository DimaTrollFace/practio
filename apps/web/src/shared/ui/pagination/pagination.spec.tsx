import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@/shared/i18n';
import { pageButton } from '@/test/pagination';
import { renderWithProviders } from '@/test/render';
import { Pagination, type PaginationProps } from './pagination';

function renderPagination(props: Partial<PaginationProps> = {}) {
  const onPageChange = vi.fn();
  const onTakeChange = vi.fn();
  renderWithProviders(
    <Pagination
      page={1}
      take={10}
      count={30}
      onPageChange={onPageChange}
      onTakeChange={onTakeChange}
      {...props}
    />,
  );
  return { onPageChange, onTakeChange };
}

const pages = () => within(screen.getByTestId('pagination-pages'));

describe('Pagination', () => {
  it('shows one button per page and marks the current one', () => {
    renderPagination({ page: 2 });

    expect(
      pages()
        .getAllByRole('button')
        .map((b) => b.textContent)
        .filter(Boolean),
    ).toEqual(['1', '2', '3']);
    expect(pages().getByRole('button', { current: 'page' }).textContent).toBe(
      '2',
    );
  });

  it('reports the one-based number of the clicked page', async () => {
    const user = userEvent.setup();
    const { onPageChange } = renderPagination();

    await user.click(pageButton(3));

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('rounds a partial last page up', () => {
    renderPagination({ count: 21 });

    expect(
      pages()
        .getAllByRole('button')
        .map((b) => b.textContent)
        .filter(Boolean),
    ).toEqual(['1', '2', '3']);
  });

  it('offers 10, 25, 50 and 100 per page by default and reports the choice', async () => {
    const user = userEvent.setup();
    const { onTakeChange } = renderPagination();

    await user.click(
      within(screen.getByTestId('pagination-page-size')).getByRole('combobox'),
    );
    const options = within(screen.getByRole('listbox')).getAllByRole('option');

    expect(options.map((o) => o.textContent)).toEqual([
      '10',
      '25',
      '50',
      '100',
    ]);

    await user.click(options[1]);

    expect(onTakeChange).toHaveBeenCalledWith(25);
  });

  it('accepts custom page size options', async () => {
    const user = userEvent.setup();
    renderPagination({ take: 5, pageSizeOptions: [5, 15] });

    await user.click(
      within(screen.getByTestId('pagination-page-size')).getByRole('combobox'),
    );

    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['5', '15']);
  });

  describe('range', () => {
    // cimode drops interpolated values; a real language renders the numbers.
    // Only the numbers are checked, so a copy change does not fail the test.
    beforeEach(() => i18n.changeLanguage('en'));
    afterEach(() => i18n.changeLanguage('cimode'));

    const rangeNumbers = () =>
      screen.getByTestId('pagination-range').textContent?.match(/\d+/g);

    it('shows the items on the current page and the total', () => {
      renderPagination({ page: 3, take: 10, count: 25 });

      expect(rangeNumbers()).toEqual(['21', '25', '25']);
    });

    it('stays when everything fits on one page, while the page buttons hide', () => {
      renderPagination({ take: 25, count: 20 });

      expect(screen.queryByTestId('pagination-pages')).toBeNull();
      expect(screen.getByTestId('pagination-page-size')).toBeTruthy();
      expect(rangeNumbers()).toEqual(['1', '20', '20']);
    });
  });

  it('hides the page-size select when the smallest size holds every item', () => {
    renderPagination({ take: 10, count: 10 });

    expect(screen.queryByTestId('pagination-page-size')).toBeNull();
    expect(screen.queryByTestId('pagination-pages')).toBeNull();
    expect(screen.getByTestId('pagination-range')).toBeTruthy();
  });

  it('renders nothing when there are no items', () => {
    renderPagination({ count: 0 });

    expect(screen.queryByTestId('pagination-range')).toBeNull();
    expect(screen.queryByTestId('pagination-pages')).toBeNull();
    expect(screen.queryByTestId('pagination-page-size')).toBeNull();
  });
});
