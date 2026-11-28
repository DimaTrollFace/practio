import { describe, expect, it } from 'vitest';
import { renderHtmlTemplate, renderTextTemplate } from './render-template';

describe('renderTextTemplate', () => {
  it('fills every placeholder', () => {
    const result = renderTextTemplate({
      template: 'Open {{url}} within {{minutes}} minutes. {{url}}',
      values: { url: 'https://x.test', minutes: 30 },
    });

    expect(result).toBe(
      'Open https://x.test within 30 minutes. https://x.test',
    );
  });

  it('keeps special characters as they are', () => {
    const result = renderTextTemplate({
      template: '{{value}}',
      values: { value: 'a&b' },
    });

    expect(result).toBe('a&b');
  });

  it('throws when a placeholder has no value', () => {
    expect(() =>
      renderTextTemplate({ template: 'Hi {{name}}', values: {} }),
    ).toThrow('Template value "name" is missing');
  });
});

describe('renderHtmlTemplate', () => {
  it('escapes values', () => {
    const result = renderHtmlTemplate({
      template: '<a href="{{url}}">link</a>',
      values: { url: 'https://x.test/?a=1&b="2"' },
    });

    expect(result).toBe(
      '<a href="https://x.test/?a=1&amp;b=&quot;2&quot;">link</a>',
    );
  });
});
