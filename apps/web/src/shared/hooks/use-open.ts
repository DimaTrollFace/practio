import { useCallback, useState } from 'react';

export interface UseOpenResult {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
}

// Open/closed state for a dialog, drawer or menu. The handlers keep their
// identity across renders, so they are safe to pass to memoized children.
export function useOpen(isInitiallyOpen = false): UseOpenResult {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);

  const onOpen = useCallback(() => setIsOpen(true), []);
  const onClose = useCallback(() => setIsOpen(false), []);
  const onToggle = useCallback(
    () => setIsOpen((isPreviouslyOpen) => !isPreviouslyOpen),
    [],
  );

  return { isOpen, onOpen, onClose, onToggle };
}
