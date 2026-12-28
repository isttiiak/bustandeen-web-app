const ACTION_LABELS: Record<string, string> = {
  'donation.verify': 'Verified donation',
  'donation.reject': 'Rejected donation',
  'donation.export': 'Downloaded the donations',
  'expense.export': 'Downloaded the costs',
  'account.exportAuditLog': 'Downloaded the audit log',
  'donation.delete': 'Deleted donation',
  'expense.add': 'Added expense',
  'expense.delete': 'Deleted expense',
  'quarterly.publish': 'Published quarterly stats',
  'quarterly.unpublish': 'Unpublished quarterly stats',
  'quarterly.delete': 'Deleted quarterly stats',
  'donor.email': 'Sent donor appreciation email',
  'zikrRequest.approve': 'Approved zikr request',
  'zikrRequest.reject': 'Rejected zikr request',
  'library.updateCategory': 'Re-categorized library item',
  'library.update': 'Edited library item',
  'library.delete': 'Deleted library item',
  'account.create': 'Created admin account',
  'account.invite': 'Invited an Ansar',
  'account.inviteCancel': 'Cancelled an invitation',
  'account.inviteAccepted': 'Accepted their invitation',
  'account.rename': "Changed an admin's name",
  'account.signOutEverywhere': 'Signed out everywhere',
  'account.mfaBackupCodesRenewed': 'Made new backup codes',
  'account.mfaRemoved': 'Removed their own authenticator',
  'account.activate': 'Activated admin account',
  'account.deactivate': 'Deactivated admin account',
  'account.setDomain': "Changed an Ansar's domain",
  'user.disable': 'Disabled user account',
  'user.view': "Opened a person's details",
  'user.enable': 'Re-enabled user account',
  'user.reengagementEmail': 'Sent re-engagement email',
  'feedback.reply': 'Replied to feedback',
  'feedback.markRepliedExternal': 'Marked feedback replied (sent via Zoho)',
  'feedback.archive': 'Archived feedback',
  'feedback.delete': 'Deleted feedback',
  'email.compose.send': 'Sent a composed email',
  'user.delete': 'Deleted user account',
  'user.deleteLater': 'Closed an account, to be deleted later',
  'user.keep': 'Kept an account that was to be deleted',
  'user.resendWelcome': 'Sent welcome email',
  'user.customEmail': 'Sent custom email to user',
  'announcement.create': 'Published announcement',
  'announcement.deactivate': 'Deactivated announcement',
  'user.welcomeBackfill': 'Sent welcome emails to older accounts',
  'email.compose.reply': 'Replied to feedback (composed email)',
  'email.update.send': 'Sent an update email',
  'email.update.prepare': 'Prepared an update email',
  'email.update.pause': 'Paused an update email',
  'email.update.resume': 'Resumed an update email',
  'email.update.cancel': 'Cancelled the rest of an update email',
  'email.update.retry': 'Retried a failed update email',
  'mailbox.reply': 'Replied in the founder mailbox',
  'mailbox.markRepliedExternal': 'Marked mailbox message replied (sent via Zoho)',
  'mailbox.archive': 'Archived mailbox message',
  'mailbox.delete': 'Deleted mailbox message',
  'moonSighting.create': 'Added a moon sighting',
  'moonSighting.replace': 'Changed a moon sighting',
  'moonSighting.deactivate': 'Withdrew a moon sighting',
  'donation.reopen': 'Reopened a decided donation',
  'zikrRequest.reopen': 'Reopened a decided zikr request',
  'account.signIn': 'Entered their password (sign-in)',
  'account.spareCreated': 'Made the spare Servant (command line)',
  'account.relinked': 'Connected to a new Firebase login',
  'account.emailChoices': 'Changed which emails they get',
  'account.passwordChanged': 'Changed their own admin password',
  'account.sendPasswordReset': 'Sent an admin a password reset link',
  'account.forgotPassword': 'Asked for a password reset link (sign-in page)',
  'account.mfaEnrolled': 'Set up their authenticator',
  'account.mfaBackupCodeUsed': 'Signed in with a backup code',
  'account.mfaReset': "Reset an admin's authenticator",
  'account.mfaPolicyOn': 'Turned two-step sign-in on',
  'account.mfaPolicyOff': 'Turned two-step sign-in off',
  'feedback.note': 'Wrote an internal note on feedback',
  'feedback.noteRemoved': 'Removed an internal note on feedback',
  'replyTemplate.create': 'Added a saved reply',
  'replyTemplate.update': 'Changed a saved reply',
  'replyTemplate.delete': 'Deleted a saved reply',
  'email.test': 'Sent a test email to themselves',
  'announcement.update': 'Corrected the banner',
  'reference.check': 'Marked a reference as checked',
  'reference.clear': 'Cleared a reference check',
};

/** The areas of the audit log and the first word of their actions, as the
 *  server filters them (adminAudit.service AUDIT_AREAS). */
export const AUDIT_AREAS = {
  sadaqah: ['donation', 'expense', 'quarterly', 'donor'],
  zikr: ['zikrRequest', 'library'],
  users: ['user'],
  accounts: ['account'],
  messages: ['feedback', 'mailbox', 'email', 'replyTemplate'],
  broadcast: ['announcement', 'moonSighting'],
  references: ['reference'],
} as const;

/** Every action of one area ('' is all of them) and its words, for the filter. */
export function auditActions(
  area: keyof typeof AUDIT_AREAS | ''
): [action: string, label: string][] {
  const kinds: readonly string[] = area ? AUDIT_AREAS[area] : [];
  return Object.entries(ACTION_LABELS)
    .filter(([action]) => !area || kinds.includes(action.split('.')[0] ?? ''))
    .sort(([, a], [, b]) => a.localeCompare(b));
}

const ENTRY_ID = /^[a-f0-9]{24}$/;
const PAGES: Record<string, string> = {
  Donation: '/admin/sadaqah',
  FeedbackMessage: '/admin/feedback',
  ZikrRequest: '/admin/zikr-requests',
};

/** Where an entry's person, donation, message or request can be opened, if it
 *  still can be. */
export function auditTargetLink(entry: {
  action: string;
  targetType: string;
  targetId: string;
}): string | null {
  const { action, targetType, targetId } = entry;
  if (action.endsWith('.delete')) return null;
  if (targetType === 'User')
    return targetId === 'batch' ? null : `/admin/users/${encodeURIComponent(targetId)}`;
  const page = Object.prototype.hasOwnProperty.call(PAGES, targetType)
    ? PAGES[targetType]
    : undefined;
  return page && ENTRY_ID.test(targetId) ? `${page}?id=${targetId}` : null;
}

export const DOMAIN_LABELS: Record<string, string> = {
  general: 'Zikr, feedback and broadcast',
  sadaqah: 'Sadaqah',
};
export const STATUS_LABELS: Record<string, string> = {
  'source-verified': 'checked at the source',
  'scholar-confirmed': 'confirmed by a scholar',
  'needs-correction': 'needs correction',
};

/** An audit log action in words. */
export const auditActionLabel = (action: string): string => ACTION_LABELS[action] ?? action;
