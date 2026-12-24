import { create } from 'zustand';

/** A yes-or-no question before an action. */
interface AdminQuestion {
  title: string;
  message: string;
  /** What the yes button does, in its own words ("Delete"), never "OK". */
  confirmLabel: string;
  /** Removes something or cannot be undone: the yes button is red. */
  danger?: boolean;
}

interface AdminConfirmState {
  question: AdminQuestion | null;
  resolve: ((yes: boolean) => void) | null;
  settle: (yes: boolean) => void;
}

export const useAdminConfirmStore = create<AdminConfirmState>((set, get) => ({
  question: null,
  resolve: null,
  settle: (yes) => {
    const { resolve } = get();
    set({ question: null, resolve: null });
    resolve?.(yes);
  },
}));

/**
 * Asks in the panel's own dialog (AdminConfirm, in AdminLayout) and waits:
 * `if (await askAdmin({ ... })) remove.mutate(id);`
 */
export function askAdmin(question: AdminQuestion): Promise<boolean> {
  useAdminConfirmStore.getState().settle(false);
  return new Promise((resolve) => useAdminConfirmStore.setState({ question, resolve }));
}
