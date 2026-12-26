import { fastDate } from '@bustandeen/core';
import { useAuthStore } from '../store/useAuthStore.js';
import { DEMO_BIRTH_DATE, latestBirthday, type Birthday } from '../utils/birthday.js';
import { useLiveDay } from './useLiveDay.js';
import { useUserProfile } from './useUserProfile.js';

const civilToday = () => fastDate();

/** The signed-in person's latest birthday, following the civil date at their place. */
export function useBirthday(): { birthday: Birthday | null; isLoading: boolean } {
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const { data: profile, isLoading } = useUserProfile();
  const today = useLiveDay(civilToday);
  const birthDate = isDemoMode ? DEMO_BIRTH_DATE : profile?.birthDate;
  return { birthday: latestBirthday(birthDate, today), isLoading };
}
