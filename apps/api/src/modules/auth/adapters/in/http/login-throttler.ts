import { normalizeEmail } from '../../../../../shared/normalize-email';

// The parts of the raw request the trackers read. The throttler hands over
// the Express request before validation, so every field may be anything.
interface TrackedRequest {
  body?: { email?: unknown };
  ip?: unknown;
}

// The email limiter keys on the address. A body without one is keyed by IP
// so those requests do not share a single bucket. The guard runs before the
// validation pipe, so this cannot rely on the DTO transform.
export function loginTracker(req: TrackedRequest): string {
  const email = requestEmail(req);
  if (!email) return requestIp(req);

  return email;
}

// The address from one IP. A single client guessing at an account hits this
// limit, while the owner signing in from elsewhere keeps their own count.
export function loginEmailIpTracker(req: TrackedRequest): string {
  const ip = requestIp(req);
  const email = requestEmail(req);
  if (!email) return ip;

  return `${email}|${ip}`;
}

function requestEmail(req: TrackedRequest): string {
  const email = req.body?.email;
  if (typeof email !== 'string') return '';

  return normalizeEmail(email);
}

function requestIp(req: TrackedRequest): string {
  return typeof req.ip === 'string' ? req.ip : '';
}
