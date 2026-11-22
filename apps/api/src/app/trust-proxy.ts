// Parses TRUST_PROXY for Express's 'trust proxy' setting. Unset means
// "don't trust", so req.ip stays the socket address. Behind a proxy, set the
// number of hops (e.g. 1), or a subnet/name list such as "loopback".
export function parseTrustProxy(
  value: string | undefined,
): boolean | number | string {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === 'false') return false;
  if (trimmed === 'true') return true;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);

  return trimmed;
}
