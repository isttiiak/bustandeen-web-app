import { useEffect, useState } from 'react';

/** Whole seconds until `iso` (0 once it has passed or when there is none); ticks once a second. */
export function useSecondsUntil(iso: string | null | undefined): number {
  const target = iso ? new Date(iso).getTime() : 0;
  const [now, setNow] = useState(() => Date.now());
  const remaining = Math.max(0, Math.ceil((target - now) / 1000));
  const running = remaining > 0;
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running, target]);
  return remaining;
}
