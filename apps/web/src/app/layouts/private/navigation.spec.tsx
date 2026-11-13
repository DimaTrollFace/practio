import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { renderWithProviders } from '../../../test/render';
import { PrivateLayout } from './index';

const links = [
  ['nav-dashboard', '/'],
  ['nav-patients', '/patients'],
  ['nav-calendar', '/calendar'],
  ['nav-employees', '/employees'],
  ['nav-settings', '/settings'],
  ['nav-permissions', '/permissions'],
] as const;

function installMatchMedia(mobile: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: mobile && query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function renderLayout(path = '/') {
  return renderWithProviders(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PrivateLayout />}>
          {links.map(([label, routePath]) => (
            <Route
              key={routePath}
              element={<h1>{label}</h1>}
              path={routePath}
            />
          ))}
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('PrivateLayout navigation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('desktop rail', () => {
    beforeEach(() => {
      installMatchMedia(false);
    });

    it('should link each item to its route', () => {
      renderLayout();
      const nav = screen.getByRole('navigation');

      for (const [label, routePath] of links) {
        expect(
          within(nav).getByRole('link', { name: label }).getAttribute('href'),
        ).toBe(routePath);
      }

      expect(
        within(nav)
          .getByRole('link', { name: 'nav-dashboard' })
          .getAttribute('aria-current'),
      ).toBe('page');
      expect(within(nav).getByText('nav-main')).toBeTruthy();
      expect(within(nav).getByText('nav-system')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'nav-open' })).toBeNull();
    });

    it('should hide labels when the rail collapses and show them again', async () => {
      const user = userEvent.setup();
      renderLayout();
      const nav = screen.getByRole('navigation');

      await user.click(screen.getByRole('button', { name: 'nav-collapse' }));

      expect(nav.parentElement?.getAttribute('data-collapsed')).toBe('true');
      expect(
        within(nav).getByText('nav-main').getAttribute('aria-hidden'),
      ).toBe('true');
      expect(
        within(nav).getByText('nav-dashboard').getAttribute('aria-hidden'),
      ).toBe('true');
      expect(
        within(nav)
          .getByRole('link', { name: 'nav-dashboard' })
          .getAttribute('title'),
      ).toBe('nav-dashboard');

      await user.click(screen.getByRole('button', { name: 'nav-expand' }));

      expect(nav.parentElement?.hasAttribute('data-collapsed')).toBe(false);
      expect(
        within(nav).getByText('nav-dashboard').hasAttribute('aria-hidden'),
      ).toBe(false);
    });
  });

  describe('mobile drawer', () => {
    beforeEach(() => {
      installMatchMedia(true);
    });

    it('should open the drawer from the burger and close it after a link', async () => {
      const user = userEvent.setup();
      renderLayout();

      expect(screen.queryByRole('link', { name: 'nav-dashboard' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'nav-collapse' })).toBeNull();

      await user.click(screen.getByRole('button', { name: 'nav-open' }));

      const patients = await screen.findByRole('link', {
        name: 'nav-patients',
      });
      expect(patients.getAttribute('href')).toBe('/patients');

      await user.click(patients);

      expect(
        await screen.findByRole('heading', { name: 'nav-patients' }),
      ).toBeTruthy();
      await waitFor(() => {
        expect(screen.queryByRole('link', { name: 'nav-patients' })).toBeNull();
      });
    });
  });
});
