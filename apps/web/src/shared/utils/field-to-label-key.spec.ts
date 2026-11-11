import { describe, expect, it } from 'vitest';
import { fieldToLabelKey } from './field-to-label-key';

describe('fieldToLabelKey', () => {
  it('splits a camel-case name into a label key', () => {
    expect(fieldToLabelKey('firstName')).toBe('first-name');
  });

  it('drops a trailing ID suffix', () => {
    expect(fieldToLabelKey('userID')).toBe('user');
  });

  it('keeps an already lowercase key', () => {
    expect(fieldToLabelKey('email')).toBe('email');
  });
});
