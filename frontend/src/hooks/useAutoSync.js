import { useEffect, useRef } from 'react';

/**
 * Runs a silent background sync every `intervalMs` when the tab is visible.
 * Automatically pauses when the tab is hidden and syncs immediately when returning.
 */
const useAutoSync = (callback, intervalMs = 15000, enabled = true) => {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        savedCallback.current?.();
      }
    }, intervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        savedCallback.current?.();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs, enabled]);
};

export default useAutoSync;