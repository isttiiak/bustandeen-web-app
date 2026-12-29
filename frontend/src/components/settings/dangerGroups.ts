import { AcademicCapIcon, BookOpenIcon, HandRaisedIcon } from '@heroicons/react/24/outline';
import { CrescentIcon, FlowerIcon, MosqueIcon, TasbihIcon } from '../icons/IslamicIcons.js';
import type { SvgIcon } from './settingsParts.js';

// ── Unified danger zone (Istiak's spec): EVERY data-erase control lives here,
// grouped per feature, with full AND partial options. ─────────────────────────
export interface DangerRow {
  id: string;
  label: string;
  detail: string;
  method: 'delete' | 'post' | 'patch';
  endpoint: string;
  body?: Record<string, unknown>;
  /** Said once more with "Yes, do it": what else changes. */
  warning?: string;
  /** partial action (indented under the group's "everything" row) */
  sub?: boolean;
}
export interface DangerGroup {
  id: string;
  Icon: SvgIcon;
  title: string;
  /** icon colour so groups are recognizable at a glance */
  tone: string;
  rows: DangerRow[];
}

export const DANGER_GROUPS: DangerGroup[] = [
  {
    id: 'zikr',
    Icon: TasbihIcon,
    title: 'Zikr',
    tone: 'text-brand-emerald',
    rows: [
      {
        id: 'zikr-all',
        label: 'All zikr data',
        detail: 'Counts, daily history, goal and streak',
        method: 'delete',
        endpoint: '/api/zikr/all',
      },
    ],
  },
  {
    id: 'salat',
    Icon: MosqueIcon,
    title: 'Prayer',
    tone: 'text-brand-info',
    rows: [
      {
        id: 'salat-all',
        label: 'All prayer logs',
        detail: 'Every prayer log and its analytics',
        method: 'delete',
        endpoint: '/api/salat/all',
      },
    ],
  },
  {
    id: 'fasting',
    Icon: CrescentIcon,
    title: 'Fasting',
    tone: 'text-brand-gold',
    rows: [
      {
        id: 'fasting-all',
        label: 'All fasting data',
        detail: 'Every fast, qaḍā and kaffārah progress, and vows',
        method: 'delete',
        endpoint: '/api/fasting/all',
      },
      {
        id: 'fasting-qada',
        label: 'Qaḍā only',
        detail: 'Make-up fasts and the count still owed',
        method: 'delete',
        endpoint: '/api/fasting/category/qada',
        sub: true,
      },
      {
        id: 'fasting-kaffarah',
        label: 'Kaffārah only',
        detail: 'Kaffārah fasts and their settings',
        method: 'delete',
        endpoint: '/api/fasting/category/kaffarah',
        sub: true,
      },
      {
        id: 'fasting-voluntary',
        label: 'Voluntary only',
        detail: 'Mondays and Thursdays, white days, Arafah and others',
        method: 'delete',
        endpoint: '/api/fasting/category/voluntary',
        sub: true,
      },
      {
        id: 'fasting-ramadan',
        label: 'Ramadan only',
        detail: 'The Ramadan tracker, tarawih included',
        method: 'delete',
        endpoint: '/api/fasting/category/ramadan',
        sub: true,
      },
      {
        id: 'fasting-vows',
        label: 'Vows (nadhr) only',
        detail: 'Vow fasts and the list of vows',
        method: 'delete',
        endpoint: '/api/fasting/category/nadhr',
        sub: true,
      },
    ],
  },
  {
    id: 'quran',
    Icon: BookOpenIcon,
    title: 'Quran',
    tone: 'text-brand-info',
    rows: [
      {
        id: 'quran-all',
        label: 'All Quran data',
        detail: 'Reading logs, streak, bookmarks, notes on āyāt and khatms',
        method: 'delete',
        endpoint: '/api/quran/all',
      },
      {
        id: 'quran-khatam',
        label: 'Reset khatam journey',
        detail: 'Your place goes back to 1:1. Completed khatms stay counted.',
        method: 'post',
        endpoint: '/api/quran/khatam/reset',
        sub: true,
      },
      {
        id: 'quran-goal',
        label: 'Remove reading goal',
        detail: 'No daily goal. Your history stays.',
        method: 'patch',
        endpoint: '/api/quran/profile',
        body: { dailyGoalAyat: 0 },
        sub: true,
      },
    ],
  },
  {
    id: 'hifz',
    Icon: AcademicCapIcon,
    title: 'Hifz',
    tone: 'text-brand-emerald',
    rows: [
      {
        id: 'hifz-all',
        label: 'All Hifz data',
        detail: 'Memorised āyāt, revision schedule and daily targets',
        method: 'delete',
        endpoint: '/api/hifz/all',
      },
      {
        id: 'hifz-cursor',
        label: 'Start new āyāt from 1:1 again',
        detail: 'Āyāt you have memorised keep their progress.',
        method: 'post',
        endpoint: '/api/hifz/cursor/reset',
        sub: true,
      },
    ],
  },
  {
    id: 'nudge-history',
    Icon: HandRaisedIcon,
    title: 'Friends',
    tone: 'text-brand-gold',
    rows: [
      {
        id: 'nudge-history-all',
        label: 'Nudge history',
        detail: 'Every nudge you received and sent, from your own lists only',
        method: 'delete',
        endpoint: '/api/social/nudges/history',
      },
    ],
  },
  {
    id: 'cycle',
    Icon: FlowerIcon,
    title: 'Rayhanah Cycle',
    tone: 'text-brand-pink',
    rows: [
      {
        id: 'cycle-all',
        label: 'All cycle data',
        detail: 'History, wellness notes and settings, visible only to you',
        method: 'delete',
        endpoint: '/api/cycle/all',
        warning:
          'No prayer or fast is added to what you owe. Your streaks and the 60-day fasting count may become shorter, because those days are no longer known as excused. The fasts you still have to make up stay as a number, without their dates.',
      },
    ],
  },
];
