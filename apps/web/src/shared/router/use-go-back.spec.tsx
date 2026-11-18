import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useGoBack } from './use-go-back';

function renderAt(history: string[]) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={history} initialIndex={history.length - 1}>
      {children}
    </MemoryRouter>
  );

  return renderHook(
    () => ({
      goBack: useGoBack('/employees'),
      location: useLocation(),
      navigationType: useNavigationType(),
    }),
    { wrapper },
  );
}

describe('useGoBack', () => {
  it('steps back in history, keeping the previous URL as it was', () => {
    const { result } = renderAt(['/employees?search=ada&p=2', '/employees/42']);

    act(() => result.current.goBack());

    expect(result.current.location.pathname).toBe('/employees');
    expect(result.current.location.search).toBe('?search=ada&p=2');
    expect(result.current.navigationType).toBe('POP');
  });

  it('opens the fallback when the page was opened directly', () => {
    const { result } = renderAt(['/employees/42']);

    act(() => result.current.goBack());

    expect(result.current.location.pathname).toBe('/employees');
    expect(result.current.navigationType).toBe('PUSH');
  });
});
