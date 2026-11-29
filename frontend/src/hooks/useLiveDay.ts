import { useEffect, useState } from 'react';

/** A day that a screen left open keeps following: checked every minute and on return to the
 * tab (audit M16: days fixed when a screen opened were wrong after Fajr, midnight, Maghrib). */
export function useLiveDay(getDay: () => string): string {
  const [day, setDay] = useState(getDay);
  useEffect(() => {
    const check = () => setDay(getDay());
    const id = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, [getDay]);
  return day;
}
