let accessToken: string | undefined;

export function setAccessToken(token: string): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = undefined;
}

export function readAccessToken(): string | undefined {
  return accessToken;
}
