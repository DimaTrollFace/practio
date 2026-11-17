import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { Select, type SelectOption } from './select';

const OPTIONS: SelectOption<number>[] = [
  { id: 1, title: 'Cardiology' },
  { id: 2, title: 'Pediatrics' },
  { id: 3, title: 'Radiology', isActive: false },
];

const openList = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('combobox'));
  return within(screen.getByRole('listbox'));
};

describe('Select', () => {
  it('shows the title of the option whose id is the value', () => {
    renderWithProviders(
      <Select options={OPTIONS} value={2} onChange={vi.fn()} />,
    );

    expect(screen.getByRole('combobox')).toHaveProperty('value', 'Pediatrics');
  });

  it('reports the id of the picked option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <Select options={OPTIONS} value={null} onChange={onChange} />,
    );

    const list = await openList(user);
    await user.click(list.getByRole('option', { name: 'Cardiology' }));

    expect(onChange).toHaveBeenCalledWith(
      expect.anything(),
      1,
      'selectOption',
      expect.anything(),
    );
  });

  it('reports an array of ids in multiple mode', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <Select multiple options={OPTIONS} value={[1]} onChange={onChange} />,
    );

    const list = await openList(user);
    await user.click(list.getByRole('option', { name: 'Pediatrics' }));

    expect(onChange.mock.calls[0][1]).toEqual([1, 2]);
  });

  it('disables inactive options', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Select options={OPTIONS} value={null} onChange={vi.fn()} />,
    );

    const list = await openList(user);

    expect(
      list
        .getByRole('option', { name: 'Radiology' })
        .getAttribute('aria-disabled'),
    ).toBe('true');
  });

  it('shows the translated empty state', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Select options={[]} value={null} onChange={vi.fn()} />,
    );

    await user.click(screen.getByRole('combobox'));

    expect(screen.getByText('select-no-options')).toBeTruthy();
  });

  it('resolves the value once options arrive', () => {
    const { rerender } = renderWithProviders(
      <Select options={[]} value={2} onChange={vi.fn()} />,
    );

    rerender(<Select options={OPTIONS} value={2} onChange={vi.fn()} />);

    expect(screen.getByRole('combobox')).toHaveProperty('value', 'Pediatrics');
  });
});
