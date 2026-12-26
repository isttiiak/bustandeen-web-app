import { MutationCache, QueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ADMIN_QUEUE_KEY } from '../hooks/useAdminStats.js';
import { actionErrorText } from '../utils/adminErrors.js';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** The screen shows this action's failure itself, beside its form. */
      showsError?: boolean;
      /** Said when it worked and the screen alone would not show it. */
      success?: string;
    };
  }
}

/**
 * The admin panel's query client. Every action that fails is reported here,
 * so a new button cannot fail silently because its screen forgot to.
 */
export const createAdminQueryClient = (): QueryClient => {
  const client: QueryClient = new QueryClient({
    mutationCache: new MutationCache({
      onError: (err, _variables, _context, mutation) => {
        if (mutation.meta?.showsError) return;
        const text = actionErrorText(err);
        // The text is the id: a burst of the same failure is one message.
        if (text) toast.error(text, { id: text, duration: 6000 });
      },
      onSuccess: (_data, _variables, _context, mutation) => {
        if (mutation.meta?.success) toast.success(mutation.meta.success);
        // Most actions take something off a queue, so the menu's counts follow.
        void client.invalidateQueries({ queryKey: ADMIN_QUEUE_KEY });
      },
    }),
    defaultOptions: {
      // networkMode 'always': without a connection a request fails and says
      // so. The default holds it back: a list would load for ever, and an
      // approval would go out by itself once the connection returned.
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        retry: 1,
        networkMode: 'always',
      },
      mutations: { networkMode: 'always' },
    },
  });
  return client;
};
