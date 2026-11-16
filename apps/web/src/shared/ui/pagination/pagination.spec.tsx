import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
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

    await user.click(pages().getByRole('button', { name: /page 3/i }));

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
});
