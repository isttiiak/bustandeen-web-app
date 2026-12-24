import {
  BanknotesIcon,
  BookOpenIcon,
  ClipboardDocumentListIcon,
  EnvelopeIcon,
  HeartIcon,
  InboxStackIcon,
  MegaphoneIcon,
  MoonIcon,
  PaperAirplaneIcon,
  ShieldCheckIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import type { ComponentType } from 'react';
import type { AdminQueueKind } from '../../hooks/useAdminStats.js';

/** Who may open a page besides the Servant, who may open them all. */
type Area = 'sadaqah' | 'general' | null;

interface AdminPage {
  to: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  ansar: Area;
  /** The queue whose count stands beside the name. */
  queue?: AdminQueueKind;
}

/**
 * The panel's menu, one place for the sidebar and the phone menu. `ansar`
 * must match what the API allows, or an Ansar sees a page that refuses them
 * (adminNav.test.ts compares it with the route guards).
 */
export const ADMIN_NAV: { group: string; pages: AdminPage[] }[] = [
  {
    group: 'Review',
    pages: [
      {
        to: '/admin/sadaqah',
        icon: BanknotesIcon,
        label: 'Sadaqah',
        ansar: 'sadaqah',
        queue: 'sadaqah',
      },
      {
        to: '/admin/zikr-requests',
        icon: InboxStackIcon,
        label: 'Zikr requests',
        ansar: 'general',
        queue: 'zikr',
      },
      {
        to: '/admin/feedback',
        icon: EnvelopeIcon,
        label: 'Feedback',
        ansar: 'general',
        queue: 'feedback',
      },
      { to: '/admin/references', icon: BookOpenIcon, label: 'Reference checks', ansar: 'general' },
    ],
  },
  {
    group: 'People',
    pages: [
      { to: '/admin/users', icon: UsersIcon, label: 'Users', ansar: null },
      { to: '/admin/accounts', icon: ShieldCheckIcon, label: 'Ansars', ansar: null },
    ],
  },
  {
    group: 'Messages',
    pages: [
      { to: '/admin/broadcast', icon: MegaphoneIcon, label: 'Broadcast', ansar: 'general' },
      { to: '/admin/compose-email', icon: PaperAirplaneIcon, label: 'Compose email', ansar: null },
    ],
  },
  {
    group: 'Site',
    pages: [
      { to: '/admin/moon-sighting', icon: MoonIcon, label: 'Moon sighting', ansar: 'general' },
    ],
  },
  {
    group: 'System',
    pages: [
      { to: '/admin/audit-log', icon: ClipboardDocumentListIcon, label: 'Audit log', ansar: null },
      { to: '/admin/ops-health', icon: HeartIcon, label: 'Ops health', ansar: null },
    ],
  },
];

/** The menu of one admin: only pages they can open, no empty groups. */
export const adminNavFor = (isServant: boolean, ansarDomain: string | null): typeof ADMIN_NAV =>
  ADMIN_NAV.map(({ group, pages }) => ({
    group,
    pages: pages.filter((p) => isServant || (p.ansar !== null && p.ansar === ansarDomain)),
  })).filter((g) => g.pages.length > 0);
