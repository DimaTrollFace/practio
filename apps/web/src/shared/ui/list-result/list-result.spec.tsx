import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ListResult } from './list-result';

describe('ListResult', () => {
  it('renders only the children by default', () => {
    render(
      <ListResult>
        <div data-testid="row" />
      </ListResult>,
    );

    expect(screen.getByTestId('row')).toBeTruthy();
    expect(screen.queryByTestId('list-result-empty')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('shows the default empty state when isEmpty is set', () => {
    render(<ListResult isEmpty />);

    expect(screen.getByTestId('list-result-empty')).toBeTruthy();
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
    expect(screen.queryByTestId('list-result-empty')).toBeNull();
  });

  it('shows the error with a retry instead of the rows', () => {
    const onRetry = vi.fn();
    render(
      <ListResult isError isEmpty onRetry={onRetry}>
        <div data-testid="row" />
      </ListResult>,
    );

    expect(screen.getByTestId('list-result-error')).toBeTruthy();
    expect(screen.queryByTestId('row')).toBeNull();
    expect(screen.queryByTestId('list-result-empty')).toBeNull();

    fireEvent.click(screen.getByTestId('list-result-retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the loader, not the error, while a retry loads', () => {
    render(
      <ListResult isError isLoading>
        <div data-testid="row" />
      </ListResult>,
    );

    expect(screen.queryByTestId('list-result-error')).toBeNull();
    expect(screen.getByTestId('row')).toBeTruthy();
    expect(screen.getByRole('progressbar')).toBeTruthy();
  });

  it('shows a custom error slot instead of the default', () => {
    render(<ListResult isError errorSlot={<div data-testid="error" />} />);

    expect(screen.getByTestId('error')).toBeTruthy();
    expect(screen.queryByTestId('list-result-error')).toBeNull();
  });

  it('offers no retry without onRetry', () => {
    render(<ListResult isError />);

    expect(screen.getByTestId('list-result-error')).toBeTruthy();
    expect(screen.queryByTestId('list-result-retry')).toBeNull();
  });
});
