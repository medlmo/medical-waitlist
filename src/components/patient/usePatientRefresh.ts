import { useCallback, useEffect, useRef, useState } from 'react';

export function retryAfterSeconds(value: unknown) {
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
  const date = Date.parse(String(value));
  return Number.isFinite(date) ? Math.max(1, Math.ceil((date - Date.now()) / 1000)) : 900;
}

export function usePatientRefresh(onRefresh: () => void) {
  const [countdown, setCountdown] = useState(0);
  const timer = useRef<number | null>(null);
  const refreshRef = useRef(onRefresh);

  useEffect(() => {
    refreshRef.current = onRefresh;
  }, [onRefresh]);

  const cancelRefresh = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setCountdown(0);
  }, []);

  const scheduleRefresh = useCallback((seconds: number) => {
    cancelRefresh();
    const deadline = Date.now() + Math.max(1, Math.ceil(seconds)) * 1000;
    setCountdown(Math.max(1, Math.ceil(seconds)));
    timer.current = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining > 0) return;

      if (timer.current !== null) window.clearInterval(timer.current);
      timer.current = null;
      refreshRef.current();
    }, 1000);
  }, [cancelRefresh]);

  useEffect(() => () => {
    if (timer.current !== null) window.clearInterval(timer.current);
  }, []);

  return { countdown, scheduleRefresh, cancelRefresh };
}
