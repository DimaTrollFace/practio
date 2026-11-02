export const TOKEN_DIGEST = Symbol('TOKEN_DIGEST');

export interface TokenDigest {
  hash(value: string): string;
}
