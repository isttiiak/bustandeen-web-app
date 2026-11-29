import { useState } from 'react';
import { useLiveDay } from './useLiveDay.js';

/**
 * A value kept per day on a screen that may be left open over the change of day. The day and
 * its value always change together, before anything reads them: an effect never sees the
 * old day's value under the new day's name.
 */
export function useDayKeyed<T>(getDay: () => string, read: (day: string) => T) {
  const day = useLiveDay(getDay);
  const [held, setHeld] = useState(() => ({ day, value: read(day) }));
  let current = held;
  if (held.day !== day) {
    current = { day, value: read(day) };
    setHeld(current); // during render, on purpose: React re-renders before any effect runs
  }
  return {
    day,
    value: current.value,
    setValue: (value: T) => setHeld({ day, value }),
  };
}
