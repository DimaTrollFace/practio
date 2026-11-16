import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListResult } from './list-result';

describe('ListResult', () => {
  it('renders only the children by default', () => {
    render(
      <ListResult>
        <div data-testid="row" />
      </ListResult>,
    );

    expect(screen.getByTestId('row')).toBeTruthy();
    expect(screen.queryByText('list-empty-title')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('shows the default empty state when isEmpty is set', () => {
    render(<ListResult isEmpty />);

    expect(screen.getByText('list-empty-title')).toBeTruthy();
    expect(screen.getByText('list-empty-subtitle')).toBeTruthy();
  });

  it('shows custom slots instead of the defaults', () => {
    render(
      <ListResult
        isEmpty
        isLoading
        emptySlot={<div data-testid="empty" />}
        loadingSlot={<div data-testid="loading" />}
      />,
    );

    expect(screen.getByTestId('empty')).toBeTruthy();
    expect(screen.getByTestId('loading')).toBeTruthy();
    expect(screen.queryByText('list-empty-title')).toBeNull();
  });

  it('keeps its own class next to a caller class', () => {
    const { container } = render(<ListResult className="custom" />);

    const root = container.firstChild as HTMLElement;

    expect(root.classList).toContain('custom');
    expect(root.className).toMatch(/root/);
  });
});
