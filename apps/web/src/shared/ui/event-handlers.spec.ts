import type { KeyboardEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { onKey } from './event-handlers';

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
