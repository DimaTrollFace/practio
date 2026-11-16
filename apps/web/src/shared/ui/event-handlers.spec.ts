import type { KeyboardEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  onKey,
  preventDefault,
  stopAndPrevent,
  stopPropagation,
} from './event-handlers';

const createEvent = () => ({
  preventDefault: vi.fn(),
  stopPropagation: vi.fn(),
});

describe('onKey', () => {
  it('calls the callback with the event only for the matching key', () => {
    const cb = vi.fn();
    const handler = onKey('Enter', cb);
    const enter = { key: 'Enter' } as KeyboardEvent<Element>;

    handler({ key: 'Escape' } as KeyboardEvent<Element>);
    handler(enter);

    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenCalledWith(enter);
  });
});

describe('event helpers', () => {
  it('preventDefault only prevents default', () => {
    const event = createEvent();

    preventDefault(event);

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });

  it('stopPropagation only stops propagation', () => {
    const event = createEvent();

    stopPropagation(event);

    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('stopAndPrevent does both', () => {
    const event = createEvent();

    stopAndPrevent(event);

    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });
});
