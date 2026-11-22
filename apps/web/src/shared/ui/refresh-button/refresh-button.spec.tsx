import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { RefreshButton } from './refresh-button';

const button = () => screen.getByTestId<HTMLButtonElement>('refresh-button');

describe('RefreshButton', () => {
  it('calls onRefresh on click', async () => {
    const user = setupUser();
    const onRefresh = vi.fn();
    renderWithProviders(<RefreshButton onRefresh={onRefresh} />);

    await user.click(button());

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('is disabled while loading', () => {
    renderWithProviders(<RefreshButton onRefresh={vi.fn()} isLoading />);

    expect(button().disabled).toBe(true);
  });

  it('shows its label next to the icon', () => {
    renderWithProviders(<RefreshButton onRefresh={vi.fn()} />);

    expect(button().textContent).toBe('refresh');
    expect(button().querySelector('svg')).toBeTruthy();
  });

  it('takes a custom test id', () => {
    renderWithProviders(
      <RefreshButton onRefresh={vi.fn()} data-testid="custom" />,
    );

    expect(screen.getByTestId('custom')).toBeTruthy();
  });
});
