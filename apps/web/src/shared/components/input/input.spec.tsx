import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import { Input } from './input';

function textbox(): HTMLInputElement {
  const input = screen.getByRole('textbox');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('Expected a text input');
  }

  return input;
}

function ClearableName({ onClear }: { onClear?: () => void }) {
  const [value, setValue] = useState('Ada');

  return (
    <Input
      label="Name"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onClear={onClear}
    />
  );
}

describe('Input', () => {
  it('hides the clear button when the value is empty', () => {
    renderWithProviders(<Input label="Name" value="" onChange={vi.fn()} />);

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('hides the clear button when the value is null', () => {
    renderWithProviders(
      <Input
        label="Name"
        value={null as unknown as string}
        onChange={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button')).toBeNull();
    expect(textbox().value).toBe('');
  });

  it('hides the clear button when the field is read only', () => {
    renderWithProviders(
      <Input label="Name" readOnly value="Ada" onChange={vi.fn()} />,
    );

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('hides the clear button when clearing is disabled', () => {
    renderWithProviders(
      <Input disableClearable label="Name" value="Ada" onChange={vi.fn()} />,
    );

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('clears the field, notifies the form and calls onClear', async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();

    renderWithProviders(<ClearableName onClear={onClear} />);

    await user.click(screen.getByRole('button'));

    // The value only reaches '' through onChange, so the form heard it.
    expect(textbox().value).toBe('');
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('marks a required label', () => {
    renderWithProviders(
      <Input required label="Name" value="" onChange={vi.fn()} />,
    );

    // MUI puts a thin space before the asterisk.
    expect(screen.getByText('Name').textContent).toBe('Name *');
  });
});
