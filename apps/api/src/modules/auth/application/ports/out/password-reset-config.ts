export const PASSWORD_RESET_CONFIG = Symbol('PASSWORD_RESET_CONFIG');

export interface PasswordResetConfig {
  ttlSeconds(): number;
}
