import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { HeaderSlotContent, HeaderSlotOutlet } from './header-slot';

// Different element types, so React remounts the outlet on a swap, as the
// private layout does when it switches between desktop and mobile headers.
function DesktopHeader() {
  return (
    <header data-testid="desktop">
      <HeaderSlotOutlet />
    </header>
  );
}

function MobileHeader() {
  return (
    <nav data-testid="mobile">
      <HeaderSlotOutlet />
    </nav>
  );
}

type LayoutProps = {
  isMobile?: boolean;
  isOutletShown?: boolean;
};

function Layout({ isMobile = false, isOutletShown = true }: LayoutProps) {
  let header = null;
  if (isOutletShown) header = isMobile ? <MobileHeader /> : <DesktopHeader />;

  return (
    <>
      {header}
      <HeaderSlotContent>
        <span>Page title</span>
      </HeaderSlotContent>
    </>
  );
}

describe('HeaderSlotContent', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders its children inside the outlet', () => {
    render(<Layout />);

    expect(
      within(screen.getByTestId('desktop')).getByText('Page title'),
    ).toBeTruthy();
  });

  it('renders nothing without an outlet', () => {
    render(<Layout isOutletShown={false} />);

    expect(screen.queryByText('Page title')).toBeNull();
  });

  it('moves into an outlet that mounts later', () => {
    const { rerender } = render(<Layout isOutletShown={false} />);

    rerender(<Layout />);

    expect(
      within(screen.getByTestId('desktop')).getByText('Page title'),
    ).toBeTruthy();
  });

  it('follows the outlet when the layout swaps headers', () => {
    const { rerender } = render(<Layout />);

    rerender(<Layout isMobile />);

    expect(
      within(screen.getByTestId('mobile')).getByText('Page title'),
    ).toBeTruthy();
    expect(screen.getAllByText('Page title')).toHaveLength(1);

    rerender(<Layout />);

    expect(
      within(screen.getByTestId('desktop')).getByText('Page title'),
    ).toBeTruthy();
    expect(screen.getAllByText('Page title')).toHaveLength(1);
  });

  it('renders into the outlet with the same name', () => {
    render(
      <>
        <div data-testid="main">
          <HeaderSlotOutlet />
        </div>
        <div data-testid="actions">
          <HeaderSlotOutlet name="actions" />
        </div>
        <HeaderSlotContent>
          <span>Page title</span>
        </HeaderSlotContent>
        <HeaderSlotContent name="actions">
          <span>Add</span>
        </HeaderSlotContent>
      </>,
    );

    expect(
      within(screen.getByTestId('main')).getByText('Page title'),
    ).toBeTruthy();
    expect(within(screen.getByTestId('main')).queryByText('Add')).toBeNull();
    expect(within(screen.getByTestId('actions')).getByText('Add')).toBeTruthy();
  });

  it('stops listening for new outlets after unmount', () => {
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<Layout />);

    unmount();

    expect(removeListener).toHaveBeenCalledWith(
      'header-slot:mount',
      expect.any(Function),
    );
  });
});
