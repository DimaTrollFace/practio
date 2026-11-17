import { act, renderHook } from '@testing-library/react';
import type { KeyboardEvent, ReactNode, SyntheticEvent } from 'react';
import type { FieldPath, FieldValues } from 'react-hook-form';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '@/shared/i18n';
import type { FieldRenderProps } from '../use-field-props';
import { useFilterForm, type UseFilterFormProps } from './use-filter-form';
import { useFilterInputProps } from './use-filter-input-props';
import { useFilterSelectProps } from './use-filter-select-props';

type Filters = { search: string; status: string; page: number };

const APPLIED: Filters = { search: 'ann', status: 'active', page: 2 };

type HookProps = Partial<UseFilterFormProps<Filters>>;

/** Renders the hook with both fields registered, like a mounted filter panel. */
const renderFilterForm = (initialProps: HookProps = {}) =>
  renderHook(
    ({ defaultValues = APPLIED, onApply = vi.fn(), ...props }: HookProps) => {
      const form = useFilterForm<Filters>({ defaultValues, onApply, ...props });
      form.register('search', { minLength: 2 });
      form.register('status');
      return form;
    },
    { initialProps },
  );

function I18nWrapper({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

function renderProps(): FieldRenderProps {
  return {
    field: {
      name: 'search' as FieldPath<FieldValues>,
      value: '',
      onChange: vi.fn(),
      onBlur: vi.fn(),
      ref: vi.fn(),
    },
    fieldState: {
      invalid: false,
      isDirty: false,
      isTouched: false,
      isValidating: false,
    },
  };
}

describe('useFilterForm', () => {
  describe('applyFilters', () => {
    it('does not call onApply when nothing changed', async () => {
      const onApply = vi.fn();
      const { result } = renderFilterForm({ onApply });

      await act(() => result.current.applyFilters());

      expect(onApply).not.toHaveBeenCalled();
    });

    it('calls onApply with the changed values', async () => {
      const onApply = vi.fn();
      const { result } = renderFilterForm({ onApply });

      act(() => result.current.setValue('search', 'bob'));
      await act(() => result.current.applyFilters());

      expect(onApply).toHaveBeenCalledWith({
        search: 'bob',
        status: 'active',
        page: 2,
      });
    });

    it('does not call onApply when the values are invalid', async () => {
      const onApply = vi.fn();
      const { result } = renderFilterForm({ onApply });

      act(() => result.current.setValue('search', 'b'));
      await act(() => result.current.applyFilters());

      expect(onApply).not.toHaveBeenCalled();
    });
  });

  describe('when defaultValues change from outside (e.g. Redux)', () => {
    it('shows the new values right after the rerender', () => {
      const { result, rerender } = renderFilterForm();

      rerender({
        defaultValues: { search: 'zed', status: 'archived', page: 1 },
      });

      expect(result.current.getValues()).toEqual({
        search: 'zed',
        status: 'archived',
        page: 1,
      });
    });

    it('does not reset for a new object with the same content', () => {
      const { result, rerender } = renderFilterForm();

      act(() => result.current.setValue('search', 'typed'));
      rerender({ defaultValues: { ...APPLIED } });

      expect(result.current.getValues('search')).toBe('typed');
    });

    it('overrides the user edits by default', () => {
      const { result, rerender } = renderFilterForm();

      act(() => result.current.setValue('search', 'typed'));
      rerender({ defaultValues: { ...APPLIED, status: 'archived' } });

      expect(result.current.getValues()).toEqual({
        ...APPLIED,
        status: 'archived',
      });
    });

    it('keeps the edited fields with keepDirtyValues', () => {
      const resetOptions = { keepDirtyValues: true };
      const { result, rerender } = renderFilterForm({ resetOptions });

      act(() =>
        result.current.setValue('search', 'typed', { shouldDirty: true }),
      );
      rerender({
        resetOptions,
        defaultValues: { ...APPLIED, status: 'archived' },
      });

      expect(result.current.getValues('search')).toBe('typed');
      expect(result.current.getValues('status')).toBe('archived');
    });

    it('compares applyFilters against the latest values', async () => {
      const onApply = vi.fn();
      const { result, rerender } = renderFilterForm({ onApply });

      rerender({ onApply, defaultValues: { ...APPLIED, search: 'bob' } });
      await act(() => result.current.applyFilters());

      expect(onApply).not.toHaveBeenCalled();
    });
  });

  it('keeps Date values as dates', () => {
    const from = new Date('2026-01-15T00:00:00Z');
    const { result } = renderHook(() =>
      useFilterForm({ defaultValues: { from }, onApply: vi.fn() }),
    );

    const value = result.current.getValues('from');

    expect(value).toBeInstanceOf(Date);
    expect(value.getTime()).toBe(from.getTime());
  });
});

describe('useFilterInputProps', () => {
  it('keeps the placeholder, hides the label and helper text', () => {
    const shared = { applyFilters: vi.fn(), size: 'small' as const };
    const { result } = renderHook(() => useFilterInputProps(shared), {
      wrapper: I18nWrapper,
    });

    const props = result.current(renderProps());

    expect(props.placeholder).toBe('search-placeholder');
    expect(props.label).toBeUndefined();
    expect(props.helperText).toBeUndefined();
    expect(props.size).toBe('small');
    expect(props).not.toHaveProperty('applyFilters');
  });

  it('calls applyFilters on Enter, blur and clear only', () => {
    const shared = { applyFilters: vi.fn() };
    const { result } = renderHook(() => useFilterInputProps(shared), {
      wrapper: I18nWrapper,
    });
    const field = renderProps();
    const props = result.current(field);

    props.onKeyDown({ key: 'a' } as KeyboardEvent);
    expect(shared.applyFilters).not.toHaveBeenCalled();

    props.onKeyDown({ key: 'Enter' } as KeyboardEvent);
    props.onBlur();
    props.onClear();

    expect(field.field.onBlur).toHaveBeenCalledTimes(1);
    expect(shared.applyFilters).toHaveBeenCalledTimes(3);
  });

  it('keeps the same mapper while shared is stable', () => {
    const shared = { applyFilters: vi.fn() };
    const { result, rerender } = renderHook(() => useFilterInputProps(shared), {
      wrapper: I18nWrapper,
    });
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});

describe('useFilterSelectProps', () => {
  it('passes the picked value, not the event, to the field', () => {
    const shared = { applyFilters: vi.fn() };
    const { result } = renderHook(() => useFilterSelectProps(shared), {
      wrapper: I18nWrapper,
    });
    const field = renderProps();

    result.current(field).onChange({ target: {} } as SyntheticEvent, 3);

    expect(field.field.onChange).toHaveBeenCalledWith(3);
    expect(shared.applyFilters).toHaveBeenCalledTimes(1);
  });
});
