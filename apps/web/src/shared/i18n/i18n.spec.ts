import { PERMISSIONS, ROLES } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { i18n } from './index';

// Tests run in cimode, where t() returns the key, so a key missing from the
// resources never fails a behavior test. This one reads the source instead.
const sources = import.meta.glob<string>(
  ['/src/**/*.{ts,tsx}', '!/src/**/*.spec.{ts,tsx}', '!/src/test/**'],
  { query: '?raw', import: 'default', eager: true },
);

const english = i18n.getResourceBundle('en', 'translation') as Record<
  string,
  string
>;

// Literal keys: t('key') and the labelKey of navigation items.
const LITERAL_KEY = /\bt\(\s*'([^']+)'|\blabelKey:\s*'([^']+)'/g;

function literalKeys(): Map<string, string> {
  const keys = new Map<string, string>();
  for (const [file, source] of Object.entries(sources)) {
    for (const match of source.matchAll(LITERAL_KEY)) {
      keys.set(match[1] ?? match[2], file);
    }
  }
  return keys;
}

// A plural key is defined by its forms (`key_one`, `key_other`); i18next
// falls back to `_other`, so that form must exist.
function checkIsDefined(key: string): boolean {
  const isSingular = key in english;
  const isPlural = `${key}_other` in english;

  return isSingular || isPlural;
}

const missing = (keys: Iterable<string>) =>
  [...keys].filter((key) => !checkIsDefined(key));

describe('English translations', () => {
  it('finds the keys used in the source', () => {
    // Guards the scan itself: an empty match would pass every check below.
    expect(literalKeys().size).toBeGreaterThan(50);
  });

  it('define every key the source names', () => {
    const keys = literalKeys();

    expect(
      missing(keys.keys()).map((key) => `${key} (${keys.get(key)})`),
    ).toEqual([]);
  });

  it('name every role', () => {
    expect(missing(ROLES.map((role) => `role-${role}`))).toEqual([]);
  });

  it('name every permission', () => {
    expect(
      missing(PERMISSIONS.map((permission) => `permission-${permission}`)),
    ).toEqual([]);
  });
});
