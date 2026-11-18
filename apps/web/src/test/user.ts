import userEvent, { type UserEvent } from '@testing-library/user-event';

/**
 * userEvent without the timer between keystrokes. The events are the same;
 * only the wait goes, which a loaded machine stretches into seconds when a
 * test fills a whole form.
 */
export function setupUser(): UserEvent {
  return userEvent.setup({ delay: null });
}
