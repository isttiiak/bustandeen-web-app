// A new person's first day: prayers that had begun before they started are not counted by the
// app (the server keeps them, salatDebt.service FirstDay). They stay open and can be marked.
import type { PrayerId, SalatDebt } from '../hooks/useSalatLog.js';

export function firstDayOpen(
  debt: Pick<SalatDebt, 'firstDay'> | undefined,
  date: string,
  prayer: PrayerId
): boolean {
  const first = debt?.firstDay;
  return first?.date === date && first.notCounted.includes(prayer);
}
