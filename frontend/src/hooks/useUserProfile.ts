import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { forgetBirthdayNotes } from '../utils/birthday.js';
import { salatToday } from '../utils/salatDay.js';

export interface DBUserProfile {
  uid?: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  photoUrl?: string;
  avatarId?: string;
  gender?: string;
  birthDate?: string;
  occupation?: string;
  bio?: string;
  city?: string;
  country?: string;
  hijriOffset?: number;
  /** false = Automatic: the device follows its country's moon-sighting record (T4.1) */
  hijriManual?: boolean;
  dayStartMode?: 'fajr' | 'midnight' | 'maghrib';
  totalCount?: number;
  /** false = no update or re-engagement emails (Settings, or the email's own link) */
  emailUpdates?: boolean;
  /** T3.3 onboarding (utils/onboarding.ts onboardingMode). */
  onboardingRequired?: boolean;
  onboardedAt?: string | null;
  createdAt?: string;
  primaryEmail?: string;
  linkedProviders?: Array<{ provider: string; email: string; providerUid: string }>;
}

/** The editable profile fields and the picture (Google photo URL or preset
 * avatar id; the server keeps those two mutually exclusive). */
export type ProfilePatch = Partial<
  Pick<
    DBUserProfile,
    | 'displayName'
    | 'firstName'
    | 'lastName'
    | 'photoUrl'
    | 'avatarId'
    | 'gender'
    | 'occupation'
    | 'bio'
    | 'city'
    | 'country'
    | 'dayStartMode'
  >
> & {
  /** YYYY-MM-DD, or null to remove it */
  birthDate?: string | null;
  /** Finished, skipped or dismissed onboarding; the server keeps the first. */
  onboarded?: true;
  /** The user's own offset, or null = Automatic (country record, T4.1) */
  hijriOffset?: number | null;
};

export const PROFILE_KEY = ['user', 'profile'] as const;

type UserReply = { ok: boolean; user?: DBUserProfile | null; error?: string };

/** The signed-in user's own record (`GET /api/user/me`, the `toClientUser`
 * shape). Pass `fresh` on a screen that edits it, so it never starts from a
 * copy cached on another screen. */
export function useUserProfile({ fresh = false }: { fresh?: boolean } = {}) {
  const user = useAuthStore((s) => s.user);
  return useQuery<DBUserProfile | null>({
    queryKey: PROFILE_KEY,
    queryFn: async () => {
      const res = await api.get<UserReply>('/api/user/me');
      // The demo answers `{ ok: true }` with no user.
      return res.data.user ?? null;
    },
    enabled: !!user,
    // Profile data changes rarely: a 10-min stale time avoids redundant fetches
    // across page navigations; every mutation below writes the new copy.
    staleTime: 10 * 60_000,
    ...(fresh && { refetchOnMount: 'always' as const }),
  });
}

/** Shared by the account mutations: the reply's user replaces the cached copy.
 * A reply without one is an error, except in the demo (it answers every write
 * with a bare `{ ok: true }`, and there is nothing to save). */
function useUserMutation<V>(
  send: (vars: V) => Promise<UserReply>,
  /** 'always' = try the request even when the browser says it is offline, so a
   * screen with its own "could not save" message gets it at once instead of the
   * mutation waiting for the connection to return. */
  options: { networkMode?: 'online' | 'always' } = {}
) {
  const qc = useQueryClient();
  return useMutation({
    networkMode: options.networkMode,
    mutationFn: async (vars: V): Promise<DBUserProfile | null> => {
      const data = await send(vars);
      if (data.ok && !data.user && useAuthStore.getState().isDemoMode) return null;
      if (!data.ok || !data.user) throw new Error(data.error ?? 'No user in reply');
      return data.user;
    },
    onSuccess: (user) => {
      if (user) qc.setQueryData(PROFILE_KEY, user);
    },
  });
}

/** Saves profile fields and/or the picture. */
export function useUpdateProfile() {
  return useUserMutation((patch: ProfilePatch) =>
    api
      .patch<UserReply>(
        '/api/user/me',
        // Says that this app stores prayers by prayer date (utils/salatDay.ts).
        patch.dayStartMode ? { ...patch, prayerDatesFrom: salatToday() } : patch
      )
      .then((r) => r.data)
  );
}

/** Saves only the gender (asked once, in the setup or the slim bar).
 * Fails at once when offline, so the bar can say so. */
export function useSetGender() {
  return useUserMutation(
    (gender: 'male' | 'female') =>
      api.patch<UserReply>('/api/user/me', { gender }).then((r) => r.data),
    { networkMode: 'always' }
  );
}

/** Saves the gender and shows it at once (the Rayhanah entry, greetings). Throws
 * when it could not be saved. */
export function useSaveGender() {
  const { mutateAsync } = useSetGender();
  return async (gender: 'male' | 'female') => {
    await mutateAsync(gender);
    const { user, setUser } = useAuthStore.getState();
    if (!user) return;
    const updated = { ...user, gender };
    localStorage.setItem('bustandeen_user', JSON.stringify(updated));
    setUser(updated);
  };
}

/** Turns update emails on or off. Fails at once when offline, so Settings can say so. */
export function useSetEmailUpdates() {
  return useUserMutation(
    (emailUpdates: boolean) =>
      api.patch<UserReply>('/api/user/me', { emailUpdates }).then((r) => r.data),
    { networkMode: 'always' }
  );
}

/** Deletes the signed-in account on the server (`DELETE /api/user/me`). The caller
 * reads `err.response.data.error` (`staff_account`, `reauth_required`) to explain a refusal. */
export function useDeleteAccount() {
  return useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const uid = useAuthStore.getState().user?.uid;
      await api.delete('/api/user/me');
      if (uid) forgetBirthdayNotes(uid);
    },
  });
}

/** Closes the signed-in account and has it deleted after 30 days
 * (`POST /api/user/me/close`). Refused for the same reasons as useDeleteAccount. */
export function useCloseAccount() {
  return useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const uid = useAuthStore.getState().user?.uid;
      const { data } = await api.post<{ deleteAfter: string }>('/api/user/me/close');
      // They live on this device only, where nothing could remove them later.
      if (uid) forgetBirthdayNotes(uid);
      return data.deleteAfter;
    },
  });
}

/** Brings back an account its owner closed. */
export function useReopenAccount() {
  return useMutation({
    networkMode: 'always',
    mutationFn: () => api.post('/api/user/me/reopen'),
  });
}

/** Stores a Google account the user just linked in Firebase. */
export function useLinkGoogle() {
  return useUserMutation((vars: { googleEmail: string; googleUid: string }) =>
    api.post<UserReply>('/api/user/link-google', vars).then((r) => r.data)
  );
}

export function useUnlinkGoogle() {
  return useUserMutation((providerUid: string) =>
    api.post<UserReply>('/api/user/unlink-google', { providerUid }).then((r) => r.data)
  );
}

export function useSetPrimaryEmail() {
  return useUserMutation((email: string) =>
    api.patch<UserReply>('/api/user/primary-email', { email }).then((r) => r.data)
  );
}

/** What a failed account request said, for error copy: its HTTP status and
 * server message, or `offline` when no reply came back at all. */
export function requestError(err: unknown): {
  status?: number;
  message?: string;
  offline?: boolean;
} {
  if (!axios.isAxiosError(err)) return {};
  if (!err.response) return { offline: true };
  const data = err.response.data as { error?: string } | undefined;
  return { status: err.response.status, message: data?.error };
}
