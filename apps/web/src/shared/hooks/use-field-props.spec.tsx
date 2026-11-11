import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { FieldPath, FieldValues } from 'react-hook-form';
import { TranslateProvider } from '../../app/providers/translate-provider';
import { useFieldProps, type FieldRenderProps } from './use-field-props';

function renderProps(
  error?: { type: string; message: string },
): FieldRenderProps {
  return {
    field: {
      name: 'firstName' as FieldPath<FieldValues>,
      value: '',
      onChange: vi.fn(),
      onBlur: vi.fn(),
      ref: vi.fn(),
    },
    fieldState: {
      invalid: Boolean(error),
      isDirty: false,
      isTouched: false,
      isValidating: false,
      error,
    },
  };
}

describe('useFieldProps', () => {
  it('translates the label, placeholder, and error from the field name', () => {
    const { result } = renderHook(() => useFieldProps(), {
      wrapper: TranslateProvider,
    });

    const translated = result.current(renderProps());
    const invalid = result.current(
      renderProps({ type: 'required', message: 'rule-required' }),
    );

    expect(translated.label).toBe('first-name-label');
    expect(translated.placeholder).toBe('first-name-placeholder');
    expect(translated.helperText).toBe(' ');
    expect(translated.error).toBe(false);
    expect(invalid.error).toBe(true);
    expect(invalid.helperText).toBe('rule-required');
  });

  it('leaves the label unset when translation is turned off', () => {
    const { result } = renderHook(() => useFieldProps(), {
      wrapper: TranslateProvider,
    });

    const props = result.current(renderProps(), { translateLabel: false });

    expect(props.label).toBeUndefined();
    expect(props.placeholder).toBeUndefined();
  });
});
