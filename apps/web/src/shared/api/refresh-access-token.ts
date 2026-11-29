import {
  clearAccessToken,
  readAccessToken,
  setAccessToken,
} from './access-token';
import { emitSessionExpired } from './session-expiry';
import type { components } from './schema';

const REFRESH_LOCK = 'practio-refresh-access-token';

type RefreshResponse = components['schemas']['LoginResponseDto'];

// Same-tab callers share one refresh. Other tabs wait on the Web Lock below.
let refreshInFlight: Promise<boolean> | undefined;

export function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = refreshAcrossTabs().finally(() => {
    refreshInFlight = undefined;
  });

  return refreshInFlight;
}

async function refreshAcrossTabs(): Promise<boolean> {
  if (!navigator.locks) return requestRefresh();

  return navigator.locks.request(REFRESH_LOCK, () => requestRefresh());
}

const handleSuccess = (token: string) => {
  setAccessToken(token);
};
// Only a signed-in tab holds an access token, so only its failed refresh is
// an expired session. A guest's (first load, after logout) is not. The first
// failure clears the token, so parallel 401s report the expiry once.
const handleFailure = (isSignedIn: boolean) => {
  clearAccessToken();
  if (!isSignedIn) return;

  emitSessionExpired();
};

async function requestRefresh(): Promise<boolean> {
  const accessToken = readAccessToken();
  const isSignedIn = accessToken !== undefined;

  try {
    const response = await fetch(
      new URL('/api/auth/refresh', window.location.origin),
      { method: 'POST', credentials: 'include' },
    );
    if (!response.ok) {
      handleFailure(isSignedIn);
      return false;
    }

    const data = (await response.json()) as RefreshResponse;
    if (!data.accessToken) {
      handleFailure(isSignedIn);
      return false;
    }

    handleSuccess(data.accessToken);
    return true;
  } catch {
    handleFailure(isSignedIn);
    return false;
  }
}
