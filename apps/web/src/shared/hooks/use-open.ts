import { useCallback, useState } from 'react';

export interface UseOpenResult {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
}

// Open/closed state for a dialog, drawer or menu. The handlers keep their
// identity across renders, so they are safe to pass to memoized children.
export function useOpen(initialOpen = false): UseOpenResult {
  const [isOpen, setIsOpen] = useState(initialOpen);

  const onOpen = useCallback(() => setIsOpen(true), []);
  const onClose = useCallback(() => setIsOpen(false), []);
  const onToggle = useCallback(() => setIsOpen((open) => !open), []);

  return { isOpen, onOpen, onClose, onToggle };
}
