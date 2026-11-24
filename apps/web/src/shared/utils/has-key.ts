/** True when `value` is an object (not null) that has the `key` property. */
export function hasKey<K extends string>(
  value: unknown,
  key: K,
): value is Record<K, unknown> {
  const isObject = typeof value === 'object' && value !== null;

  return isObject && key in value;
}
