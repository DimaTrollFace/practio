import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { FilterPanel, type FilterPanelProps } from './filter-panel';

/** Makes every media query match (small screen) or not (large screen). */
function setSmallScreen(isSmall: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isSmall,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
}

function renderPanel(props: Partial<FilterPanelProps> = {}) {
  const onClear = vi.fn();
  const onApply = vi.fn();
  renderWithProviders(
    <FilterPanel onClear={onClear} onApply={onApply} {...props}>
      <input data-testid="field" />
    </FilterPanel>,
  );
  return { onClear, onApply };
}

describe('FilterPanel', () => {
  beforeEach(() => setSmallScreen(false));
  afterEach(() => vi.unstubAllGlobals());

  describe('on desktop', () => {
    it('renders the fields inline with no open button', () => {
      renderPanel();

      expect(
        screen
          .getByTestId('filter-panel')
          .contains(screen.getByTestId('field')),
      ).toBe(true);
      expect(screen.queryByTestId('filter-panel-open')).toBeNull();
    });

    it('calls onClear', async () => {
      const user = userEvent.setup();
      const { onClear } = renderPanel();

      await user.click(screen.getByTestId('filter-panel-clear'));

      expect(onClear).toHaveBeenCalledTimes(1);
    });
  });

  describe('isLoading prop', () => {
    const checkIsDisabled = (testId: string) =>
      (screen.getByTestId(testId) as HTMLButtonElement).disabled;

    it('disables Clear on desktop', () => {
      renderPanel({ isLoading: true });

      expect(checkIsDisabled('filter-panel-clear')).toBe(true);
    });

    it('disables only Clear in the drawer, which still opens', async () => {
      const user = userEvent.setup();
      renderPanel({ isMobile: true, isLoading: true });

      await user.click(screen.getByTestId('filter-panel-open'));

      expect(checkIsDisabled('filter-panel-clear')).toBe(true);
      expect(checkIsDisabled('filter-panel-apply')).toBe(false);
      expect(checkIsDisabled('filter-panel-close')).toBe(false);
    });

    // Leaving a field applies it, so the list is often loading by the time
    // Apply is tapped; the tap must still apply and close.
    it('applies and closes the drawer while loading', async () => {
      const user = userEvent.setup();
      const { onApply } = renderPanel({ isMobile: true, isLoading: true });

      await user.click(screen.getByTestId('filter-panel-open'));
      await user.click(screen.getByTestId('filter-panel-apply'));

      expect(onApply).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByTestId('field')).toBeNull());
    });
  });

  describe('isClearable prop', () => {
    const checkIsDisabled = (testId: string) =>
      (screen.getByTestId(testId) as HTMLButtonElement).disabled;

    it('enables Clear by default', () => {
      renderPanel();

      expect(checkIsDisabled('filter-panel-clear')).toBe(false);
    });

    it('disables Clear on desktop when there is nothing to clear', () => {
      renderPanel({ isClearable: false });

      expect(checkIsDisabled('filter-panel-clear')).toBe(true);
    });

    it('disables only Clear in the drawer when there is nothing to clear', async () => {
      const user = userEvent.setup();
      renderPanel({ isMobile: true, isClearable: false });

      await user.click(screen.getByTestId('filter-panel-open'));

      expect(checkIsDisabled('filter-panel-clear')).toBe(true);
      expect(checkIsDisabled('filter-panel-apply')).toBe(false);
    });
  });

  describe('isMobile prop', () => {
    it('forces the drawer on a large screen', () => {
      renderPanel({ isMobile: true });

      expect(screen.getByTestId('filter-panel-open')).not.toBeNull();
      expect(screen.queryByTestId('filter-panel')).toBeNull();
    });

    it('forces the inline layout on a small screen', () => {
      setSmallScreen(true);
      renderPanel({ isMobile: false });

      expect(screen.getByTestId('filter-panel')).not.toBeNull();
      expect(screen.queryByTestId('filter-panel-open')).toBeNull();
    });
  });

  describe('on mobile', () => {
    beforeEach(() => setSmallScreen(true));

    it('shows the fields only after opening the drawer', async () => {
      const user = userEvent.setup();
      renderPanel();

      expect(screen.queryByTestId('field')).toBeNull();

      await user.click(screen.getByTestId('filter-panel-open'));

      expect(
        screen
          .getByTestId('filter-panel-drawer')
          .contains(screen.getByTestId('field')),
      ).toBe(true);
    });

    it('calls onClear and keeps the drawer open', async () => {
      const user = userEvent.setup();
      const { onClear } = renderPanel();

      await user.click(screen.getByTestId('filter-panel-open'));
      await user.click(screen.getByTestId('filter-panel-clear'));

      expect(onClear).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('field')).not.toBeNull();
    });

    it('calls onApply and closes the drawer', async () => {
      const user = userEvent.setup();
      const { onApply } = renderPanel();

      await user.click(screen.getByTestId('filter-panel-open'));
      await user.click(screen.getByTestId('filter-panel-apply'));

      expect(onApply).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByTestId('field')).toBeNull());
    });

    it('closes without applying', async () => {
      const user = userEvent.setup();
      const { onApply } = renderPanel();

      await user.click(screen.getByTestId('filter-panel-open'));
      await user.click(screen.getByTestId('filter-panel-close'));

      expect(onApply).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByTestId('field')).toBeNull());
    });
  });
});
