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
    ({ defaultValues = APPLIED, onUpdate = vi.fn(), ...props }: HookProps) => {
      const form = useFilterForm<Filters>({ defaultValues, onUpdate, ...props });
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
  describe('onChangeItem', () => {
    it('does not call onUpdate when nothing changed', async () => {
      const onUpdate = vi.fn();
      const { result } = renderFilterForm({ onUpdate });

      await act(() => result.current.onChangeItem());

      expect(onUpdate).not.toHaveBeenCalled();
    });

    it('calls onUpdate with the changed values', async () => {
      const onUpdate = vi.fn();
      const { result } = renderFilterForm({ onUpdate });

      act(() => result.current.setValue('search', 'bob'));
      await act(() => result.current.onChangeItem());

      expect(onUpdate).toHaveBeenCalledWith({
        search: 'bob',
        status: 'active',
        page: 2,
      });
    });

    it('does not call onUpdate when the values are invalid', async () => {
      const onUpdate = vi.fn();
      const { result } = renderFilterForm({ onUpdate });

      act(() => result.current.setValue('search', 'b'));
      await act(() => result.current.onChangeItem());

      expect(onUpdate).not.toHaveBeenCalled();
    });
  });

  describe('when defaultValues change from outside (e.g. Redux)', () => {
    it('shows the new values right after the rerender', () => {
      const { result, rerender } = renderFilterForm();

      rerender({ defaultValues: { search: 'zed', status: 'archived', page: 1 } });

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

    it('compares onChangeItem against the latest values', async () => {
      const onUpdate = vi.fn();
      const { result, rerender } = renderFilterForm({ onUpdate });

      rerender({ onUpdate, defaultValues: { ...APPLIED, search: 'bob' } });
      await act(() => result.current.onChangeItem());

      expect(onUpdate).not.toHaveBeenCalled();
    });
  });

  it('keeps Date values as dates', () => {
    const from = new Date('2026-01-15T00:00:00Z');
    const { result } = renderHook(() =>
      useFilterForm({ defaultValues: { from }, onUpdate: vi.fn() }),
    );

    const value = result.current.getValues('from');

    expect(value).toBeInstanceOf(Date);
    expect(value.getTime()).toBe(from.getTime());
  });
});

describe('useFilterInputProps', () => {
  it('keeps the placeholder, hides the label and helper text', () => {
    const shared = { onChangeItem: vi.fn(), size: 'small' as const };
    const { result } = renderHook(() => useFilterInputProps(shared), {
      wrapper: I18nWrapper,
    });

    const props = result.current(renderProps());

    expect(props.placeholder).toBe('search-placeholder');
    expect(props.label).toBeUndefined();
    expect(props.helperText).toBeUndefined();
    expect(props.size).toBe('small');
    expect(props).not.toHaveProperty('onChangeItem');
  });

  it('calls onChangeItem on Enter, blur and clear only', () => {
    const shared = { onChangeItem: vi.fn() };
    const { result } = renderHook(() => useFilterInputProps(shared), {
      wrapper: I18nWrapper,
    });
    const field = renderProps();
    const props = result.current(field);

    props.onKeyDown({ key: 'a' } as KeyboardEvent);
    expect(shared.onChangeItem).not.toHaveBeenCalled();

    props.onKeyDown({ key: 'Enter' } as KeyboardEvent);
    props.onBlur();
    props.onClear();

    expect(field.field.onBlur).toHaveBeenCalledTimes(1);
    expect(shared.onChangeItem).toHaveBeenCalledTimes(3);
  });

  it('keeps the same mapper while shared is stable', () => {
    const shared = { onChangeItem: vi.fn() };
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
    const shared = { onChangeItem: vi.fn() };
    const { result } = renderHook(() => useFilterSelectProps(shared), {
      wrapper: I18nWrapper,
    });
    const field = renderProps();

    result.current(field).onChange({ target: {} } as SyntheticEvent, 3);

    expect(field.field.onChange).toHaveBeenCalledWith(3);
    expect(shared.onChangeItem).toHaveBeenCalledTimes(1);
  });
});
