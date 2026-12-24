import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MegaphoneIcon, XMarkIcon } from '@heroicons/react/24/outline';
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
} from '../hooks/useAdminAnnouncements.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import { focusField } from '../utils/focusField.js';
import { FieldError } from '../components/admin/FieldError.js';
import { QueryState } from '../components/admin/QueryState.js';

const EMPTY_BANNER = { title: '', body: '' };

/** Visitors see it: switched on, and its end has not passed. */
const isLive = (a: AdminAnnouncement) =>
  a.active && !(a.expiresAt && new Date(a.expiresAt).getTime() <= Date.now());

export default function AdminBroadcast() {
  const { t } = useTranslation();
  const historyQuery = useAdminAnnouncements();
  const announcements = historyQuery.data;
  const create = useCreateAnnouncement();
  const deactivate = useDeactivateAnnouncement();
  const [form, setForm] = useAdminDraft('banner', EMPTY_BANNER);
  const [tab, setTab] = useState<'banner' | 'email'>('banner');
  const titleRef = useRef<HTMLInputElement>(null);
  const endsRef = useRef<HTMLInputElement>(null);
  /** Local date and time, as the browser's field gives it. Empty: no end. */
  const [ends, setEnds] = useAdminDraft('banner-ends', '');
  const [endsPast, setEndsPast] = useState(false);
  const [reopened, setReopened] = useState(false);

  // "Reopen as new": copy an earlier banner into the form so it can be edited and published again.
  // The old row stays as it is; publishing creates a new banner and switches the active one off.
  const reopen = (a: AdminAnnouncement) => {
    setForm({ title: a.title, body: a.body });
    setReopened(true);
    titleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    titleRef.current?.focus();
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
    create.mutate(
      {
        title: form.title.trim(),
        body: form.body.trim(),
        ...(ends ? { expiresAt: new Date(ends).toISOString() } : {}),
      },
      {
        onSuccess: () => {
          setForm(EMPTY_BANNER);
          setEnds('');
          setReopened(false);
        },
      }
    );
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
                className={`${ADMIN_INPUT_SM} w-full`}
              />
              <textarea
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                rows={3}
                aria-label={t('adminBroadcast.bodyLabel', 'Banner details')}
                placeholder={t(
                  'adminBroadcast.bodyPlaceholder',
                  'Details shown next to the title…'
                )}
                className={`${ADMIN_INPUT_SM} w-full`}
              />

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
                <div>
                  <p className="text-white/70 text-[10px] uppercase tracking-wide font-bold mb-1.5">
                    {t(
                      'adminBroadcast.previewLabel',
                      'Live preview: how it appears on the public site'
                    )}
                  </p>
                  <div className="flex items-center justify-center gap-3 px-4 py-2 bg-brand-emerald/15 border border-brand-emerald/20 rounded-control text-sm">
                    <span className="text-white/90 font-semibold truncate">
                      {form.title.trim() ||
                        t('adminBroadcast.titlePlaceholder', 'e.g. Ramadan hours changed')}
                    </span>
                    <span className="text-white/70 truncate">{form.body.trim()}</span>
                    <XMarkIcon className="w-4 h-4 text-white/70 shrink-0" />
                  </div>
                </div>
              )}

              <button
                onClick={publish}
                disabled={!form.title.trim() || !form.body.trim() || create.isPending}
                className={BTN_PRIMARY}
              >
                {create.isPending ? '…' : t('adminBroadcast.publish', 'Publish')}
              </button>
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
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => reopen(a)} className={BTN_SMALL}>
                        {t('adminBroadcast.reopen', 'Reopen as new')}
                      </button>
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
