import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/i18n';
import { useSourceRoles } from './use-source-roles';

function I18nWrapper({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

describe('useSourceRoles', () => {
  // Tests run i18n in cimode, so titles are the translation keys.
  it('returns every role as a translated option', () => {
    const { result } = renderHook(() => useSourceRoles(), {
      wrapper: I18nWrapper,
    });

    expect(result.current.data).toEqual([
      { id: 'admin', title: 'role-admin' },
      { id: 'doctor', title: 'role-doctor' },
      { id: 'nurse', title: 'role-nurse' },
      { id: 'receptionist', title: 'role-receptionist' },
    ]);
  });

  it('keeps the same array across renders', () => {
    const { result, rerender } = renderHook(() => useSourceRoles(), {
      wrapper: I18nWrapper,
    });
    const first = result.current.data;

    rerender();

    expect(result.current.data).toBe(first);
  });
});
