import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/i18n';
import { getAppointmentStatusConfig } from '../utils/appointment-status-config';
import { useSourceAppointmentStatuses } from './use-source-appointment-statuses';

function I18nWrapper({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

describe('useSourceAppointmentStatuses', () => {
  // Tests run i18n in cimode, so titles are the translation keys.
  it('returns every status as a translated option', () => {
    const { result } = renderHook(() => useSourceAppointmentStatuses(), {
      wrapper: I18nWrapper,
    });

    expect(result.current.data.map(({ id, title }) => ({ id, title }))).toEqual(
      [
        { id: 'scheduled', title: 'appointment-status-scheduled' },
        { id: 'confirmed', title: 'appointment-status-confirmed' },
        { id: 'arrived', title: 'appointment-status-arrived' },
        { id: 'completed', title: 'appointment-status-completed' },
        { id: 'cancelled', title: 'appointment-status-cancelled' },
        { id: 'no-show', title: 'appointment-status-no-show' },
      ],
    );
  });

  it('gives every option the icon and colors of its status', () => {
    const { result } = renderHook(() => useSourceAppointmentStatuses(), {
      wrapper: I18nWrapper,
    });

    for (const option of result.current.data) {
      expect(option).toMatchObject(getAppointmentStatusConfig(option.id));
    }
  });

  it('maps every status to its option', () => {
    const { result } = renderHook(() => useSourceAppointmentStatuses(), {
      wrapper: I18nWrapper,
    });

    for (const option of result.current.data) {
      expect(result.current.map[option.id]).toBe(option);
    }
  });

  it('keeps the same array across renders', () => {
    const { result, rerender } = renderHook(
      () => useSourceAppointmentStatuses(),
      { wrapper: I18nWrapper },
    );
    const first = result.current.data;

    rerender();

    expect(result.current.data).toBe(first);
  });
});
