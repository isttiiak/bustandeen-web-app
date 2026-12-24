import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MegaphoneIcon } from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { BTN_PRIMARY, CARD, OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import {
  ADMIN_INPUT_SM,
  AdminTitle,
  BTN_SMALL,
  OPTION_CHIP,
} from '../components/admin/adminParts.js';
import Seo from '../components/Seo.js';
import AdminUpdateEmails from '../components/AdminUpdateEmails.js';
import {
  type AdminAnnouncement,
  useAdminAnnouncements,
  useCreateAnnouncement,
  useDeactivateAnnouncement,
  useUpdateAnnouncement,
} from '../hooks/useAdminAnnouncements.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import { focusField } from '../utils/focusField.js';
import { BannerPreview } from '../components/admin/BannerPreview.js';
import { FieldError } from '../components/admin/FieldError.js';
import { QueryState } from '../components/admin/QueryState.js';

const EMPTY_BANNER = { title: '', body: '' };
/** As the server has them (announcement.schemas.ts). */
const TITLE_MAX = 200;
const BODY_MAX = 2000;

/** A saved date as the browser's local date and time field wants it. */
const localInput = (iso: string): string => {
  const at = new Date(iso);
  return new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

/** Visitors see it: switched on, and its end has not passed. */
const isLive = (a: AdminAnnouncement) =>
  a.active && !(a.expiresAt && new Date(a.expiresAt).getTime() <= Date.now());

export default function AdminBroadcast() {
  const { t } = useTranslation();
  const historyQuery = useAdminAnnouncements();
  const announcements = historyQuery.data;
  const create = useCreateAnnouncement();
  const update = useUpdateAnnouncement();
  const deactivate = useDeactivateAnnouncement();
  const [form, setForm] = useAdminDraft('banner', EMPTY_BANNER);
  const [tab, setTab] = useState<'banner' | 'email'>('banner');
  const titleRef = useRef<HTMLInputElement>(null);
  const endsRef = useRef<HTMLInputElement>(null);
  /** Local date and time, as the browser's field gives it. Empty: no end. */
  const [ends, setEnds] = useAdminDraft('banner-ends', '');
  const [endsPast, setEndsPast] = useState(false);
  const [reopened, setReopened] = useState(false);
  /** The live banner being corrected; null while a new one is written. */
  const [editing, setEditing] = useAdminDraft<string | null>('banner-editing', null);

  const clearForm = () => {
    setForm(EMPTY_BANNER);
    setEnds('');
    setEndsPast(false);
    setReopened(false);
    setEditing(null);
  };
  const showForm = () => {
    titleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    titleRef.current?.focus();
  };

  const edit = (a: AdminAnnouncement) => {
    setForm({ title: a.title, body: a.body });
    setEnds(a.expiresAt ? localInput(a.expiresAt) : '');
    setEndsPast(false);
    setReopened(false);
    setEditing(a._id);
    showForm();
  };

  // "Reopen as new": copy an earlier banner into the form so it can be edited and published again.
  // The old row stays as it is; publishing creates a new banner and switches the active one off.
  const reopen = (a: AdminAnnouncement) => {
    setForm({ title: a.title, body: a.body });
    setEditing(null);
    setReopened(true);
    showForm();
  };

  const stop = async (a: AdminAnnouncement) => {
    const yes = await askAdmin({
      title: `Deactivate "${a.title}"?`,
      message: 'Visitors stop seeing it right away.',
      confirmLabel: 'Deactivate',
      danger: true,
    });
    if (yes) deactivate.mutate(a._id);
  };

  const publish = () => {
    if (!form.title.trim() || !form.body.trim()) return;
    if (ends && new Date(ends).getTime() <= Date.now()) {
      setEndsPast(true);
      focusField(endsRef.current);
      return;
    }
    const text = { title: form.title.trim(), body: form.body.trim() };
    const expiresAt = ends ? new Date(ends).toISOString() : null;
    if (editing) {
      update.mutate({ id: editing, ...text, expiresAt }, { onSuccess: clearForm });
    } else {
      create.mutate({ ...text, ...(expiresAt ? { expiresAt } : {}) }, { onSuccess: clearForm });
    }
  };

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminBroadcast.seoTitle', 'Broadcast')}
        description="Internal dashboard."
        path="/admin/broadcast"
        index={false}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={MegaphoneIcon}
          title={t('adminBroadcast.pageTitle', 'Broadcast')}
          subtitle={t(
            'adminBroadcast.pageSubtitle',
            'Push a banner to every visitor, or send an update email.'
          )}
        />
        <div className="flex gap-2">
          {(
            [
              ['banner', 'In-app banner'],
              ['email', 'Update emails'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={`${OPTION_CHIP} !text-sm !px-4 ${tab === id ? OPTION_ON : OPTION_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'email' && <AdminUpdateEmails />}

        {tab === 'banner' && (
          <>
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                {t('adminBroadcast.title', 'Broadcast announcement')}
              </h2>
              <p className="text-sm text-white/80 mt-1">
                {t(
                  'adminBroadcast.subtitle',
                  'Shows a banner at the top of every page on the public site (bustandeen.com), for signed-in and guest visitors alike. It never appears inside the admin panel. Only one can be active at a time; publishing a new one replaces it. Crossing it hides it only until the next reload; after three crossings it rests for 24 hours and then returns. Visitors can open the full text and choose "Close permanently", which removes it for good on that device (their own browser remembers, nothing is sent back to us).'
                )}
              </p>
            </div>

            <div className={`${CARD} p-4 space-y-3`}>
              {editing && (
                <p className="text-white/80 text-xs">
                  You are correcting the banner that is on the site now. People who closed it will
                  not see it again; for that, publish a new one.
                </p>
              )}
              {reopened && (
                <p className="text-white/80 text-xs">
                  {t(
                    'adminBroadcast.reopenedNote',
                    'Copied from an earlier banner. Change what you need, then Publish: the new banner replaces the active one.'
                  )}
                </p>
              )}
              <input
                ref={titleRef}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder={t('adminBroadcast.titlePlaceholder', 'e.g. Ramadan hours changed')}
                aria-label={t('adminBroadcast.titleLabel', 'Banner title')}
                maxLength={TITLE_MAX}
                aria-describedby="banner-title-count"
                className={`${ADMIN_INPUT_SM} w-full`}
              />
              <p id="banner-title-count" className="!mt-1 text-xs text-white/70 text-right">
                {form.title.length} of {TITLE_MAX}
              </p>
              <textarea
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                rows={3}
                aria-label={t('adminBroadcast.bodyLabel', 'Banner details')}
                placeholder={t(
                  'adminBroadcast.bodyPlaceholder',
                  'Details shown next to the title…'
                )}
                maxLength={BODY_MAX}
                aria-describedby="banner-body-count"
                className={`${ADMIN_INPUT_SM} w-full`}
              />
              <p id="banner-body-count" className="!mt-1 text-xs text-white/70 text-right">
                {form.body.length} of {BODY_MAX}
              </p>

              <div>
                <label htmlFor="banner-ends" className="block text-white/80 text-xs mb-1">
                  {t('adminBroadcast.endsLabel', 'Ends (optional, in your local time)')}
                </label>
                <input
                  id="banner-ends"
                  ref={endsRef}
                  type="datetime-local"
                  value={ends}
                  onChange={(e) => {
                    setEnds(e.target.value);
                    setEndsPast(false);
                  }}
                  aria-invalid={endsPast}
                  aria-describedby={endsPast ? 'banner-ends-error' : undefined}
                  className={`${ADMIN_INPUT_SM} ${endsPast ? '!border-red-400' : ''}`}
                />
                <FieldError id="banner-ends-error">
                  {endsPast ? 'The end must be in the future.' : undefined}
                </FieldError>
              </div>

              {(form.title.trim() || form.body.trim()) && (
                <BannerPreview
                  title={
                    form.title.trim() ||
                    t('adminBroadcast.titlePlaceholder', 'e.g. Ramadan hours changed')
                  }
                  body={form.body.trim()}
                />
              )}

              <button
                onClick={publish}
                disabled={
                  !form.title.trim() || !form.body.trim() || create.isPending || update.isPending
                }
                className={BTN_PRIMARY}
              >
                {create.isPending || update.isPending
                  ? '…'
                  : editing
                    ? 'Save the correction'
                    : t('adminBroadcast.publish', 'Publish')}
              </button>
              {editing && (
                <button onClick={clearForm} className={`${BTN_SMALL} ml-2`}>
                  Cancel
                </button>
              )}
            </div>

            <section className="space-y-3">
              <h2 className="font-bold text-sm uppercase tracking-widest text-white/80">
                {t('adminBroadcast.history', 'History')}
              </h2>
              <div className={`${CARD} p-4 space-y-2`}>
                <QueryState
                  query={historyQuery}
                  what="the banners"
                  empty={
                    announcements?.length === 0 &&
                    t('adminBroadcast.empty', 'Nothing published yet.')
                  }
                />
                {announcements?.map((a) => (
                  <div
                    key={a._id}
                    className="flex items-start justify-between gap-3 border-b border-brand-border/60 pb-2 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-white font-bold text-sm">
                        {a.title}{' '}
                        {isLive(a) && (
                          <span className="text-brand-emerald text-[10px] font-bold uppercase tracking-wide ml-1">
                            {t('adminBroadcast.active', 'active')}
                          </span>
                        )}
                      </p>
                      <p className="text-white/70 text-xs truncate">{a.body}</p>
                      <p className="text-white/70 text-[10px] mt-0.5">
                        {new Date(a.createdAt).toLocaleString()}, {a.createdBy}
                        {a.expiresAt && `, ends ${new Date(a.expiresAt).toLocaleString()}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2 shrink-0 max-w-[50%]">
                      <button onClick={() => reopen(a)} className={BTN_SMALL}>
                        {t('adminBroadcast.reopen', 'Reopen as new')}
                      </button>
                      {isLive(a) && (
                        <button onClick={() => edit(a)} className={BTN_SMALL}>
                          Edit
                        </button>
                      )}
                      {isLive(a) && (
                        <button onClick={() => stop(a)} className={BTN_SMALL}>
                          {t('adminBroadcast.deactivate', 'Deactivate')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AnimatedBackground>
  );
}
