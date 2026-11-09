export const PASSWORD_RESET_NOTIFIER = Symbol('PASSWORD_RESET_NOTIFIER');

export interface PasswordResetNotification {
  email: string;
  rawToken: string;
}

export interface PasswordResetNotifier {
  notify(notification: PasswordResetNotification): Promise<void>;
}
