import { Handler } from '@practio/types';
const SESSION_EXPIRED_EVENT = 'auth:session-expired';

/** Tells listeners that a signed-in tab's session can no longer be refreshed. */
export const emitSessionExpired = () => {
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
};

/** Runs `cb` whenever the session expires; returns the unsubscribe. */
export const subscribeToSessionExpired = (cb: Handler) => {
  window.addEventListener(SESSION_EXPIRED_EVENT, cb);
  return () => {
    window.removeEventListener(SESSION_EXPIRED_EVENT, cb);
  };
};
