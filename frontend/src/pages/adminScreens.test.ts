import { describe, it, expect } from 'vitest';
import layout from '../components/AdminLayout.tsx?raw';
import adminMenu from '../components/admin/AdminMenu.tsx?raw';
import adminNav from '../components/admin/adminNav.ts?raw';
import gate from '../components/AdminGate.tsx?raw';
import home from './AdminHome.tsx?raw';
import users from './AdminUsers.tsx?raw';
import userDetail from './AdminUserDetail.tsx?raw';
import accounts from './AdminAccounts.tsx?raw';
import auditLog from './AdminAuditLog.tsx?raw';
import feedback from './AdminFeedback.tsx?raw';
import broadcast from './AdminBroadcast.tsx?raw';
import references from './AdminReferences.tsx?raw';
import zikrRequestCard from '../components/admin/ZikrRequestCard.tsx?raw';
import zikrLibrary from '../components/admin/ZikrLibrary.tsx?raw';
import userEmails from '../components/admin/UserEmails.tsx?raw';
import userAccess from '../components/admin/UserAccess.tsx?raw';
import updateRecipients from '../components/admin/UpdateRecipients.tsx?raw';
import guide from './AdminGuide.tsx?raw';
import practiceBanner from '../practice/PracticeBanner.tsx?raw';
import compose from './AdminComposeEmail.tsx?raw';
import zikrRequests from './AdminZikrRequests.tsx?raw';
import sadaqah from './AdminSadaqah.tsx?raw';
import sadaqahPending from '../components/admin/sadaqah/PendingCard.tsx?raw';
import sadaqahSubmissions from '../components/admin/sadaqah/SubmissionsTab.tsx?raw';
import sadaqahExpenses from '../components/admin/sadaqah/ExpensesTab.tsx?raw';
import sadaqahQuarterly from '../components/admin/sadaqah/QuarterlyPublisher.tsx?raw';
import sadaqahDonorEmail from '../components/admin/sadaqah/DonorEmailAction.tsx?raw';
import sadaqahAnalytics from '../components/admin/sadaqah/AnalyticsTab.tsx?raw';
import sadaqahUtils from '../components/admin/sadaqah/adminSadaqahUtils.ts?raw';
import opsHealth from './AdminOpsHealth.tsx?raw';
import updateEmails from '../components/AdminUpdateEmails.tsx?raw';
import fieldError from '../components/admin/FieldError.tsx?raw';
import queryState from '../components/admin/QueryState.tsx?raw';
import adminPager from '../components/admin/AdminPager.tsx?raw';
import bannerPreview from '../components/admin/BannerPreview.tsx?raw';
import categorySelect from '../components/admin/CategorySelect.tsx?raw';
import choice from '../components/admin/Choice.tsx?raw';
import copyButton from '../components/admin/CopyButton.tsx?raw';
import areaPicker from '../components/admin/AreaPicker.tsx?raw';
import backupCodes from '../components/admin/BackupCodes.tsx?raw';
import inviteAnsar from '../components/admin/InviteAnsar.tsx?raw';
import nameForm from '../components/admin/NameForm.tsx?raw';
import ownMfaDialog from '../components/admin/OwnMfaDialog.tsx?raw';
import myAccount from './AdminMyAccount.tsx?raw';
import invitePage from './AdminInvite.tsx?raw';
import emailChoices from '../components/admin/EmailChoices.tsx?raw';
import emailPreview from '../components/admin/EmailPreview.tsx?raw';
import feedbackCard from '../components/admin/FeedbackCard.tsx?raw';
import feedbackReplyForm from '../components/admin/FeedbackReplyForm.tsx?raw';
import oneEntryNote from '../components/admin/OneEntryNote.tsx?raw';
import replyTemplates from '../components/admin/ReplyTemplates.tsx?raw';
import libraryItemRow from '../components/admin/LibraryItemRow.tsx?raw';
import zikrEntryFields from '../components/admin/ZikrEntryFields.tsx?raw';
import updateEmailRow from '../components/admin/UpdateEmailRow.tsx?raw';
import reauthDialog from '../components/admin/AdminReauthDialog.tsx?raw';
import passwordDialog from '../components/admin/AdminPasswordDialog.tsx?raw';
import accountDeletions from '../components/admin/AccountDeletions.tsx?raw';
import dailyActivity from '../components/admin/DailyActivityPanel.tsx?raw';
import adminTable from '../components/admin/AdminTable.tsx?raw';
import deleteUserDialog from '../components/admin/DeleteUserDialog.tsx?raw';
import userTimeline from '../components/admin/UserTimeline.tsx?raw';
import bannerEditor from '../components/admin/BannerEditor.tsx?raw';
import exportButton from '../components/admin/ExportButton.tsx?raw';
import adminSearchBox from '../components/admin/AdminSearch.tsx?raw';
import statementMatch from '../components/admin/sadaqah/StatementMatch.tsx?raw';
import adminDialog from '../components/admin/AdminDialog.tsx?raw';
import adminConfirm from '../components/admin/AdminConfirm.tsx?raw';
import forgotPassword from '../components/admin/AdminForgotPassword.tsx?raw';
import sessionEnding from '../components/admin/AdminSessionEnding.tsx?raw';
import moonSighting from './AdminMoonSighting.tsx?raw';
import mfaStep from '../components/admin/AdminMfaStep.tsx?raw';
import founderMailbox from '../components/FounderMailbox.tsx?raw';

// T3.2 Admin pages (staff only, English only): the arch hero on Home, a compact
// AdminTitle elsewhere (E6), shared card/button classes, SVG icons, readable ink (no ink
// below /70), theme tokens and no em dashes in the visible copy. Every
// admin page and shared admin component is listed here.
const DASH_OR_EMOJI = /—|\p{Extended_Pictographic}|[✓✔←→↗]/u;
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

const FILES: Record<string, string> = {
  AdminLayout: layout,
  AdminMenu: adminMenu,
  adminNav,
  AdminDialog: adminDialog,
  AdminConfirm: adminConfirm,
  AdminForgotPassword: forgotPassword,
  AdminSessionEnding: sessionEnding,
  AdminGate: gate,
  AdminHome: home,
  AdminUsers: users,
  AdminUserDetail: userDetail,
  AdminAccounts: accounts,
  AdminAuditLog: auditLog,
  AdminFeedback: feedback,
  AdminBroadcast: broadcast,
  AdminReferences: references,
  AdminComposeEmail: compose,
  AdminZikrRequests: zikrRequests,
  AdminUpdateEmails: updateEmails,
  UpdateEmailRow: updateEmailRow,
  FieldError: fieldError,
  QueryState: queryState,
  AdminPager: adminPager,
  AdminTable: adminTable,
  DeleteUserDialog: deleteUserDialog,
  UserTimeline: userTimeline,
  BannerEditor: bannerEditor,
  ExportButton: exportButton,
  AdminSearch: adminSearchBox,
  StatementMatch: statementMatch,
  LibraryItemRow: libraryItemRow,
  BannerPreview: bannerPreview,
  CategorySelect: categorySelect,
  Choice: choice,
  CopyButton: copyButton,
  EmailChoices: emailChoices,
  AreaPicker: areaPicker,
  BackupCodes: backupCodes,
  InviteAnsar: inviteAnsar,
  NameForm: nameForm,
  OwnMfaDialog: ownMfaDialog,
  AdminMyAccount: myAccount,
  AdminInvite: invitePage,
  EmailPreview: emailPreview,
  FeedbackCard: feedbackCard,
  FeedbackReplyForm: feedbackReplyForm,
  OneEntryNote: oneEntryNote,
  ReplyTemplates: replyTemplates,
  ZikrEntryFields: zikrEntryFields,
  AdminSadaqah: sadaqah,
  // The Sadaqah admin tabs, cut out of the page (audit P4-1).
  AdminSadaqahPendingCard: sadaqahPending,
  AdminSadaqahSubmissionsTab: sadaqahSubmissions,
  AdminSadaqahExpensesTab: sadaqahExpenses,
  AdminSadaqahQuarterlyPublisher: sadaqahQuarterly,
  AdminSadaqahDonorEmailAction: sadaqahDonorEmail,
  AdminSadaqahAnalyticsTab: sadaqahAnalytics,
  AdminSadaqahUtils: sadaqahUtils,
  AdminOpsHealth: opsHealth,
  AdminReauthDialog: reauthDialog,
  AdminPasswordDialog: passwordDialog,
  AccountDeletions: accountDeletions,
  DailyActivityPanel: dailyActivity,
  AdminMfaStep: mfaStep,
  FounderMailbox: founderMailbox,
  AdminGuide: guide,
  PracticeBanner: practiceBanner,
  ZikrRequestCard: zikrRequestCard,
  ZikrLibrary: zikrLibrary,
  UserEmails: userEmails,
  UserAccess: userAccess,
  UpdateRecipients: updateRecipients,
};
const SCREENS: Record<string, string> = {
  AdminHome: home,
  AdminUsers: users,
  AdminUserDetail: userDetail,
  AdminMyAccount: myAccount,
  AdminAccounts: accounts,
  AdminAuditLog: auditLog,
  AdminFeedback: feedback,
  AdminBroadcast: broadcast,
  AdminReferences: references,
  AdminComposeEmail: compose,
  AdminZikrRequests: zikrRequests,
  AdminSadaqah: sadaqah,
  AdminOpsHealth: opsHealth,
  AdminMoonSighting: moonSighting,
  AdminGuide: guide,
};

describe('admin screens', () => {
  it.each(Object.entries(FILES))('%s: no emoji, em dash, faint ink or old styles', (_n, code) => {
    const src = stripComments(code);
    expect(src).not.toMatch(DASH_OR_EMOJI);
    expect(src).not.toMatch(/text-white\/([1-9]|[1-5]\d|6\d)\b/);
    expect(src).not.toMatch(/bg-white\/|rounded-(lg|xl|2xl|3xl)\b|font-black|backdrop-blur/);
    expect(src).not.toMatch(/rgba\(|#[0-9a-fA-F]{3,8}\b|red-500|shadow-\[0_0_|base-[23]00/);
    expect(src).not.toMatch(/className="(card|btn)\b|\bbtn btn-/);
  });

  it.each(Object.entries(SCREENS))('%s: one title', (name, code) => {
    expect(code.match(/<Admin(Hero|Title)\b/g)).toEqual([
      name === 'AdminHome' ? '<AdminHero' : '<AdminTitle',
    ]);
  });
});

// U8 production check: the reject email box said "leave blank to send
// nothing" but came pre-filled, so a rejection email went out by default.
describe('zikr request reject email', () => {
  it('starts blank; the draft is only fetched for Approve or on purpose', () => {
    const start = zikrRequestCard.slice(
      zikrRequestCard.indexOf('const startReview'),
      zikrRequestCard.indexOf('const cancel')
    );
    expect(start).toMatch(/if \(type === 'approving'\) loadDraft\('approved'\)/);
    expect(start).not.toMatch(/'rejected'/);
    expect(zikrRequestCard).toMatch(/onClick=\{\(\) => loadDraft\('rejected'\)\}/);
    expect(zikrRequestCard).toContain('Reject without email');
  });
});

// Reference checks (v5.193.0): clearing a public mark asks first.
describe('reference checks', () => {
  it('Clear goes through the confirm dialog, never straight from the select', () => {
    expect(references).toMatch(/if \(m\) void askToClear\(r\)/);
    expect(references).not.toMatch(/onChange=\{[^}]*clear\.mutate/);
    expect(references).toMatch(/if \(yes\) clear\.mutate/);
  });
});

// Audit P2-8: the irreversible or public-facing admin buttons ask first, and a past banner can be
// reopened as a new, editable one.
describe('admin confirmations and reopen', () => {
  // One dialog for every question (E5): Escape, focus and a phone screen work the same in all.
  it.each([...Object.entries(FILES), ['AdminMoonSighting', moonSighting] as const])(
    '%s uses the panel dialog: no browser prompt, no "click again"',
    (_n, code) => {
      const text = stripComments(code);
      expect(text).not.toMatch(/window\.confirm|[^.\w]confirm\(\s*[t'"`]|<ConfirmDialog/);
      expect(text).not.toMatch(/click again/i);
      if (code !== adminDialog) expect(text).not.toMatch(/aria-modal|createPortal/);
    }
  );

  it('broadcast: Deactivate asks first, never calls the mutation straight from the click', () => {
    expect(broadcast).not.toMatch(/onClick=\{\(\) => deactivate\.mutate/);
    expect(broadcast).toMatch(/if \(yes\) deactivate\.mutate/);
    expect(broadcast).toMatch(/onClick=\{\(\) => stop\(a\)\}/);
  });

  it('broadcast: Reopen as new copies the old text into the form and publishes as a new banner', () => {
    expect(broadcast).toContain('Reopen as new');
    // As a new one (null), and never with the old dates.
    expect(broadcast).toMatch(/write\(\{ \.\.\.formOf\(a\), starts: '', ends: '' \}, null\)/);
    expect(broadcast).toMatch(/onClick=\{\(\) => reopen\(a\)\}/);
  });

  it('quarterly report: publish, unpublish and delete each ask first', () => {
    // The publisher lives in components/admin/sadaqah/ (audit P4-1).
    expect(sadaqahQuarterly).not.toMatch(
      /onClick=\{\(\) => (publish|unpublish|deleteQuarterly)\.mutate/
    );
    for (const handler of ['confirmPublish', 'publishListed', 'unpublishListed', 'deleteListed']) {
      const body = sadaqahQuarterly.slice(sadaqahQuarterly.indexOf(`const ${handler} =`));
      expect(body.slice(0, 400), handler).toMatch(/await ask(Admin|ToPublish)\(/);
    }
  });
});
