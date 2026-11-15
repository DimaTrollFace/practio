export const fieldToLabelKey = <T extends Record<string, unknown>>(
    field: keyof T
  ) => {
    return String(field)
      .replace(/ID/g, '')
      .replace(/[A-Z]+/g, (substring) => {
        return `-${substring}`;
      })
      .replace(/[ ]+/g, '-')
      .toLowerCase()
      .replace(/^-/gi, '');
  };