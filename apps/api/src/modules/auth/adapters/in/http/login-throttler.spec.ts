import { describe, expect, it } from 'vitest';
import { loginEmailIpTracker, loginTracker } from './login-throttler';

const clientIp = '203.0.113.5';
const otherClientIp = '198.51.100.20';
const normalizedEmail = 'ada@example.com';

describe('loginTracker', () => {
  it('keys the limiter on a trimmed, lowercased email', () => {
    const fromPaddedAddress = loginTracker({
      body: { email: '  Ada@Example.com  ' },
      ip: clientIp,
    });
    const fromOtherIp = loginTracker({
      body: { email: normalizedEmail },
      ip: otherClientIp,
    });

    expect(fromPaddedAddress).toBe(normalizedEmail);
    expect(fromOtherIp).toBe(fromPaddedAddress);
  });

  it('falls back to the IP when the body has no email', () => {
    expect(loginTracker({ body: {}, ip: clientIp })).toBe(clientIp);
  });

  it('falls back to the IP when the email is not a string', () => {
    expect(loginTracker({ body: { email: 42 }, ip: clientIp })).toBe(clientIp);
  });

  it('falls back to the IP when the email is blank', () => {
    expect(loginTracker({ body: { email: '   ' }, ip: clientIp })).toBe(
      clientIp,
    );
  });

  it('uses an empty key when neither an email nor an IP is present', () => {
    expect(loginTracker({ body: {} })).toBe('');
  });

  it('uses an empty key when the IP is not a string and there is no email', () => {
    expect(loginTracker({ body: {}, ip: 42 })).toBe('');
  });
});

describe('loginEmailIpTracker', () => {
  it('keys the limiter on the normalized email and the IP', () => {
    const tracker = loginEmailIpTracker({
      body: { email: '  Ada@Example.com  ' },
      ip: clientIp,
    });

    expect(tracker).toBe(`${normalizedEmail}|${clientIp}`);
  });

  it('gives the same email from another IP its own key', () => {
    const fromClient = loginEmailIpTracker({
      body: { email: normalizedEmail },
      ip: clientIp,
    });
    const fromOtherClient = loginEmailIpTracker({
      body: { email: normalizedEmail },
      ip: otherClientIp,
    });

    expect(fromOtherClient).not.toBe(fromClient);
  });

  it('falls back to the IP when the body has no email', () => {
    expect(loginEmailIpTracker({ body: {}, ip: clientIp })).toBe(clientIp);
  });

  it('falls back to the IP when the email is blank', () => {
    expect(loginEmailIpTracker({ body: { email: '   ' }, ip: clientIp })).toBe(
      clientIp,
    );
  });
});
