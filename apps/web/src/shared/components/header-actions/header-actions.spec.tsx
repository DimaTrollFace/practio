import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setScreen, stubResizeObserver } from '@/test/media';
import { renderWithProviders } from '@/test/render';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { HeaderActions } from './header-actions';

// Both header slots, as the private layout renders them, then the page.
function renderInLayout() {
  return renderWithProviders(
    <>
      <HeaderSlotOutlet data-testid="main-slot" />
      <HeaderSlotOutlet name="actions" data-testid="actions-slot" />
      <main data-testid="page">
        <HeaderActions data-testid="actions" className="extra">
          <button data-testid="action" />
        </HeaderActions>
      </main>
    </>,
  );
}

describe('HeaderActions', () => {
  beforeEach(() => {
    stubResizeObserver();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('on a wide screen', () => {
    beforeEach(() => setScreen('desktop'));

    it('renders the actions where it is placed, with a divider after', () => {
      renderInLayout();

      const actions = within(screen.getByTestId('page')).getByTestId('actions');
      expect(within(actions).getByTestId('action')).toBeTruthy();
      expect(actions.classList.contains('extra')).toBe(true);
      expect(actions.nextElementSibling?.getAttribute('aria-orientation')).toBe(
        'vertical',
      );
      expect(
        within(screen.getByTestId('actions-slot')).queryByTestId('action'),
      ).toBeNull();
    });
  });

  describe('on a phone', () => {
    beforeEach(() => setScreen('mobile'));

    it('moves the actions to the row under the bar', () => {
      renderInLayout();

      const actions = within(screen.getByTestId('actions-slot')).getByTestId(
        'actions',
      );
      expect(within(actions).getByTestId('action')).toBeTruthy();
      expect(actions.classList.contains('extra')).toBe(true);
      expect(
        within(screen.getByTestId('page')).queryByTestId('action'),
      ).toBeNull();
      expect(
        within(screen.getByTestId('main-slot')).queryByTestId('action'),
      ).toBeNull();
    });
  });
});
