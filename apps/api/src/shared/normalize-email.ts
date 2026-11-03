// One address, one account, one login-limit bucket. Callers compare and store
// this form. The local part is lowercased too: providers treat it as the same mailbox.
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
