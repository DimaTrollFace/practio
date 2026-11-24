import { act, renderHook } from '@testing-library/react';
import type { SyntheticEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SelectOption } from './select';
import {
  type UseAutocompleteRemoteProps,
  useAutocompleteRemote,
} from './use-autocomplete-remote';

const DELAY = 300;
const EVENT = {} as SyntheticEvent;

const ada: SelectOption<string> = { id: 'p1', title: 'Ada' };
const alan: SelectOption<string> = { id: 'p2', title: 'Alan' };
const grace: SelectOption<string> = { id: 'p3', title: 'Grace' };

type Props = UseAutocompleteRemoteProps<SelectOption<string>>;

function renderRemote(props: Partial<Props> = {}) {
  const getSearchOptions = vi.fn(async (_input: string) => [ada, alan]);

  const view = renderHook(
    (next: Partial<Props>) =>
      useAutocompleteRemote<SelectOption<string>>({
        delay: DELAY,
        getSearchOptions,
        ...next,
      }),
    { initialProps: props },
  );

  return {
    ...view,
    getSearchOptions,
    props: () => view.result.current.autocompleteProps,
  };
}

// Lets the debounce run out and the awaited requests settle.
async function settle(ms = DELAY) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('useAutocompleteRemote', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('searches only once the popup opens and the delay passes', async () => {
    const { props, getSearchOptions } = renderRemote();

    await settle();
    expect(getSearchOptions).not.toHaveBeenCalled();

    act(() => props().onOpen());
    expect(props().loading).toBe(true);
    await settle(DELAY - 1);
    expect(getSearchOptions).not.toHaveBeenCalled();

    await settle(1);
    expect(getSearchOptions).toHaveBeenCalledWith('');
    expect(props().options).toEqual([ada, alan]);
    expect(props().loading).toBe(false);
  });

  it('searches for what the user typed, once typing pauses', async () => {
    const { props, getSearchOptions } = renderRemote();
    act(() => props().onOpen());

    act(() => props().onInputChange(EVENT, 'a', 'input'));
    await settle(DELAY / 2);
    act(() => props().onInputChange(EVENT, 'ad', 'input'));
    await settle();

    expect(getSearchOptions).toHaveBeenCalledTimes(1);
    expect(getSearchOptions).toHaveBeenCalledWith('ad');
  });

  it('ignores the label MUI writes back after a pick', async () => {
    const { props, getSearchOptions } = renderRemote();
    act(() => props().onOpen());
    await settle();

    act(() => props().onInputChange(EVENT, 'Ada', 'reset'));
    await settle();

    expect(getSearchOptions).toHaveBeenCalledTimes(1);
  });

  it('drops a late answer to an older search', async () => {
    let answerFirst: ((options: SelectOption<string>[]) => void) | undefined;
    const getSearchOptions = vi
      .fn<Props['getSearchOptions']>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answerFirst = resolve;
          }),
      )
      .mockResolvedValue([grace]);
    const { props } = renderRemote({ getSearchOptions });
    act(() => props().onOpen());
    await settle();

    act(() => props().onInputChange(EVENT, 'g', 'input'));
    await settle();
    await act(async () => answerFirst?.([ada]));

    expect(props().options).toEqual([grace]);
  });

  it('starts the next opening from an empty search', async () => {
    const { props, getSearchOptions } = renderRemote();
    act(() => props().onOpen());
    act(() => props().onInputChange(EVENT, 'ad', 'input'));
    await settle();

    act(() => props().onClose());
    act(() => props().onOpen());
    await settle();

    expect(getSearchOptions).toHaveBeenLastCalledWith('');
  });

  it("loads the value's option first, without duplicates", async () => {
    const getValueOptions = vi.fn(async () => [alan]);
    const { props } = renderRemote({ value: 'p2', getValueOptions });

    await settle(0);
    expect(getValueOptions).toHaveBeenCalledWith(['p2']);
    expect(props().options).toEqual([alan]);

    act(() => props().onOpen());
    await settle();
    expect(props().options).toEqual([alan, ada]);
  });

  it('needs no request for a value picked from the search', async () => {
    const getValueOptions = vi.fn(async () => [ada]);
    const { props, rerender } = renderRemote({ getValueOptions });
    act(() => props().onOpen());
    await settle();

    rerender({ value: 'p1', getValueOptions });
    await settle(0);

    expect(getValueOptions).not.toHaveBeenCalled();
    expect(props().options).toEqual([ada, alan]);
  });

  it('keeps the label of a multiple value when the array is rebuilt', async () => {
    const getValueOptions = vi.fn(async () => [ada, alan]);
    const { rerender } = renderHook(
      ({ value }: { value: string[] }) =>
        useAutocompleteRemote<SelectOption<string>, true>({
          delay: DELAY,
          getSearchOptions: async () => [],
          getValueOptions,
          value,
        }),
      { initialProps: { value: ['p1', 'p2'] } },
    );
    await settle(0);

    rerender({ value: ['p1', 'p2'] });
    await settle(0);

    expect(getValueOptions).toHaveBeenCalledTimes(1);
  });

  it('takes inline callbacks without starting new requests', async () => {
    const getSearchOptions = vi.fn(async (_input: string) => [ada]);
    const { props, rerender } = renderRemote({ getSearchOptions });
    act(() => props().onOpen());
    await settle();

    // A new arrow each render, as a component would pass it.
    rerender({ getSearchOptions: (input) => getSearchOptions(input) });
    rerender({ getSearchOptions: (input) => getSearchOptions(input) });
    await settle();

    expect(getSearchOptions).toHaveBeenCalledTimes(1);
  });
});
