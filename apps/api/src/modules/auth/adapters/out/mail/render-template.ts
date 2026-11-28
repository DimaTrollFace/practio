const PLACEHOLDER = /\{\{(\w+)\}\}/g;

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export interface TemplateInput {
  template: string;
  values: Record<string, string | number>;
}

// Fills {{key}} placeholders. Throws when a placeholder has no value.
export function renderTextTemplate(input: TemplateInput): string {
  return fill({ ...input, escape: keepAsIs });
}

// Like renderTextTemplate, but HTML-escapes each value.
export function renderHtmlTemplate(input: TemplateInput): string {
  return fill({ ...input, escape: escapeHtml });
}

interface FillInput extends TemplateInput {
  escape: (value: string) => string;
}

function fill(input: FillInput): string {
  const { template, values, escape } = input;

  return template.replace(PLACEHOLDER, (_match, key: string) => {
    const value = values[key];
    if (value === undefined) {
      throw new Error(`Template value "${key}" is missing`);
    }

    return escape(String(value));
  });
}

function keepAsIs(value: string): string {
  return value;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}
