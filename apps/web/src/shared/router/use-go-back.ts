import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * Goes back to wherever the user came from, so the previous page keeps its
 * URL state (filters, page, sort). A page opened directly (bookmark, pasted
 * link) has nowhere in the app to go back to, so it opens `fallback` instead.
 */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate();
  // React Router keys the first location of a session 'default'.
  const isFirstPage = useLocation().key === 'default';

  return useCallback(() => {
    if (isFirstPage) {
      void navigate(fallback);
    } else {
      void navigate(-1);
    }
  }, [fallback, isFirstPage, navigate]);
}
