import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageState } from './page-state';

describe('PageState', () => {
  it('shows the icon, title, description and action', () => {
    render(
      <PageState
        icon={<svg data-testid="icon" />}
        title="Title"
        description={<span data-testid="description" />}
        action={<button data-testid="action" />}
        data-testid="state"
      />,
    );

    const state = within(screen.getByTestId('state'));
    expect(state.getByTestId('icon')).toBeTruthy();
    expect(state.getByRole('heading').textContent).toBe('Title');
    expect(state.getByTestId('description')).toBeTruthy();
    expect(state.getByTestId('action')).toBeTruthy();
  });

  it('leaves out what it is not given', () => {
    render(<PageState icon={<svg />} title="Title" data-testid="state" />);

    const state = screen.getByTestId('state');
    expect(within(state).queryByRole('button')).toBeNull();
    // Icon tile and text block only.
    expect(state.childElementCount).toBe(2);
  });
});
