import { normalizeEmail } from '../../../../../shared/normalize-email';

// The email limiter keys on the address. A body without one is keyed by IP
// so those requests do not share a single bucket. The guard runs before the
// validation pipe, so this cannot rely on the DTO transform.
export function loginTracker(req: Record<string, any>): string {
  const email = req.body?.email;

  if (typeof email !== 'string') {
    return requestIp(req);
  }

  const normalized = normalizeEmail(email);

  if (!normalized) {
    return requestIp(req);
  }

  return normalized;
}

function requestIp(req: Record<string, any>): string {
  return typeof req.ip === 'string' ? req.ip : '';
}
