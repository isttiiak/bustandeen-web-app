import { useQueryClient } from '@tanstack/react-query';
import type { PrayerId, SalatLog } from './useSalatLog.js';

/** Which prayers of a date are marked as prayed, from the log this device has already loaded.
 * It asks the server nothing: where no log is loaded, none is known to be prayed. */
export function usePrayedCheck(): (date: string) => (prayer: PrayerId) => boolean {
  const queryClient = useQueryClient();
  return (date) => {
    const log = queryClient.getQueryData<SalatLog>(['salat', 'log', date]);
    return (prayer) => {
      const status = log?.prayers[prayer]?.status;
      return status === 'completed' || status === 'kaza';
    };
  };
}
