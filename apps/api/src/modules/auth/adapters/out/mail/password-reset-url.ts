export interface PasswordResetUrlParts {
  webOrigin: string;
  rawToken: string;
}

export function buildPasswordResetUrl(parts: PasswordResetUrlParts): string {
  const token = encodeURIComponent(parts.rawToken);

  return `${parts.webOrigin}/reset-password?token=${token}`;
}
