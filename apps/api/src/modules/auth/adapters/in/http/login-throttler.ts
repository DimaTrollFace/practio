
// The email limiter keys on the address. A body without one is keyed by IP
// so those requests do not share a single bucket.
export function loginTracker(req: Record<string, any>): string {
  const email = req.body?.email;

  if (typeof email !== 'string') {
    return requestIp(req);
  }

  const normalized = email.trim().toLowerCase();

  if (!normalized) {
    return requestIp(req);
  }

  return normalized;
}

function requestIp(req: Record<string, any>): string {
  return typeof req.ip === 'string' ? req.ip : '';
}
