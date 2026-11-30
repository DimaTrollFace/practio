import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouteError } from './route-error';

function renderFailingRoute(error: unknown) {
  function FailingPage(): never {
    throw error;
  }

  const router = createMemoryRouter(
    [{ path: '/', Component: FailingPage, ErrorBoundary: RouteError }],
    { initialEntries: ['/'] },
  );
  render(<RouterProvider router={router} />);

  return router;
}

describe('RouteError', () => {
  beforeEach(() => {
    // React and React Router log every caught render error.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the error state with reload and home actions when a page throws', async () => {
    renderFailingRoute(new Error('Boom'));

    expect(await screen.findByTestId('route-error')).toBeTruthy();
    expect(screen.getByTestId('route-error-heading')).toBeTruthy();
    expect(screen.getByTestId('route-error-reload')).toBeTruthy();
    expect(screen.getByTestId('route-error-home').getAttribute('href')).toBe(
      '/',
    );
  });

  it('shows the stack in development', async () => {
    renderFailingRoute(new Error('Boom'));

    const details = await screen.findByTestId('route-error-details');
    expect(details.textContent).toContain('Boom');
  });

  it('asks for a reload when a lazy chunk fails to load', async () => {
    renderFailingRoute(
      new TypeError(
        'Failed to fetch dynamically imported module: /assets/page.js',
      ),
    );

    expect(
      await screen.findByTestId('route-error-update-heading'),
    ).toBeTruthy();
  });
});
