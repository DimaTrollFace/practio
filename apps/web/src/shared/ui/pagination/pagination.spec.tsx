import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { Pagination, type PaginationProps } from './pagination';

function renderPagination(props: Partial<PaginationProps> = {}) {
  const onPageIndexChange = vi.fn();
  const onPageSizeChange = vi.fn();
  renderWithProviders(
    <Pagination
      pageIndex={0}
      pageSize={10}
      pageCount={3}
      onPageIndexChange={onPageIndexChange}
      onPageSizeChange={onPageSizeChange}
      {...props}
    />,
  );
  return { onPageIndexChange, onPageSizeChange };
}

const pages = () => within(screen.getByTestId('pagination-pages'));

describe('Pagination', () => {
  it('shows one button per page and marks the current one', () => {
    renderPagination({ pageIndex: 1 });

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

  it('reports the zero-based index of the clicked page', async () => {
    const user = userEvent.setup();
    const { onPageIndexChange } = renderPagination();

    await user.click(pages().getByRole('button', { name: /page 3/i }));

    expect(onPageIndexChange).toHaveBeenCalledWith(2);
  });

  it('offers 10, 25, 50 and 100 per page by default and reports the choice', async () => {
    const user = userEvent.setup();
    const { onPageSizeChange } = renderPagination();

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

    expect(onPageSizeChange).toHaveBeenCalledWith(25);
  });

  it('accepts custom page size options', async () => {
    const user = userEvent.setup();
    renderPagination({ pageSize: 5, pageSizeOptions: [5, 15] });

    await user.click(
      within(screen.getByTestId('pagination-page-size')).getByRole('combobox'),
    );

    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['5', '15']);
  });
});
