import { describe, expect, it } from 'vitest';
import { loginTracker } from './login-throttler';

describe('loginTracker', () => {
  it('keys the limiter on a trimmed, lowercased email', () => {
    expect(
      loginTracker({ body: { email: '  Ada@Example.com  ' }, ip: '203.0.113.5' }),
    ).toBe('ada@example.com');
  });

  it('falls back to the IP when the body has no email', () => {
    expect(loginTracker({ body: {}, ip: '203.0.113.5' })).toBe('203.0.113.5');
    expect(loginTracker({ body: { email: 42 }, ip: '203.0.113.5' })).toBe(
      '203.0.113.5',
    );
    expect(loginTracker({ body: { email: '   ' }, ip: '203.0.113.5' })).toBe(
      '203.0.113.5',
    );
  });

  it('uses an empty key when neither an email nor an IP is present', () => {
    expect(loginTracker({ body: {} })).toBe('');
  });
});
