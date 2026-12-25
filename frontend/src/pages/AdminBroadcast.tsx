import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { countryName } from '@bustandeen/core';
import { MegaphoneIcon } from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { CARD, OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import {
  AdminTitle,
  BTN_SMALL,
  OPTION_CHIP,
  PILL_EMERALD,
  PILL_GOLD,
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
import {
  EMPTY_BANNER,
  bannerStatus,
  formOf,
  inputOf,
  type BannerForm,
} from '../utils/bannerForm.js';
import { BannerEditor } from '../components/admin/BannerEditor.js';
import { QueryState } from '../components/admin/QueryState.js';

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
  const [reopened, setReopened] = useState(false);
  /** The banner being corrected; null while a new one is written. */
  const [editing, setEditing] = useAdminDraft<string | null>('banner-editing', null);
  const status = (a: AdminAnnouncement) => bannerStatus(a, announcements ?? []);
  const corrected = editing ? announcements?.find((a) => a._id === editing) : undefined;
  const mode = !editing ? 'new' : corrected && status(corrected) === 'waiting' ? 'waiting' : 'live';

  const clearForm = () => {
    setForm(EMPTY_BANNER);
    setReopened(false);
    setEditing(null);
  };
  const write = (next: BannerForm, id: string | null) => {
    setForm(next);
    setEditing(id);
    setReopened(!id);
    titleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    titleRef.current?.focus();
  };

  // "Reopen as new": copies an earlier banner, without its dates, to publish
  // it again. The old row stays as it is.
  const reopen = (a: AdminAnnouncement) => write({ ...formOf(a), starts: '', ends: '' }, null);

  const stop = async (a: AdminAnnouncement) => {
    const waiting = status(a) === 'waiting';
    const yes = await askAdmin({
      title: waiting ? `Do not show "${a.title}"?` : `Deactivate "${a.title}"?`,
      message: waiting ? 'It will not start.' : 'Visitors stop seeing it right away.',
      confirmLabel: waiting ? 'Do not show it' : 'Deactivate',
      danger: true,
    });
    if (yes) deactivate.mutate(a._id);
  };

  const save = () => {
    const input = inputOf(form);
    if (editing) update.mutate({ id: editing, ...input }, { onSuccess: clearForm });
    else create.mutate({ ...input, country: form.country || null }, { onSuccess: clearForm });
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
                Shown at the top of every page of the app, to guests too, never in this panel. A
                visitor sees one banner: the last started that is for everyone or for their country.
                A new one replaces the one before it for the same people. Their device compares the
                country, it is not sent to us. Closing a banner hides it until the next visit, and
                after three times for 24 hours. &quot;Close permanently&quot; is under See details.
              </p>
            </div>

            <BannerEditor
              // Its messages belong to the banner in the form.
              key={editing ?? 'new'}
              form={form}
              onChange={(change) => setForm((f) => ({ ...f, ...change }))}
              mode={mode}
              note={
                mode === 'live'
                  ? 'You are correcting the banner that is on the site now. People who closed it will not see it again; for that, publish a new one.'
                  : mode === 'waiting'
                    ? 'You are correcting a banner that has not started yet.'
                    : reopened
                      ? 'Copied from an earlier banner. Change what you need, then publish it.'
                      : undefined
              }
              titleRef={titleRef}
              pending={create.isPending || update.isPending}
              onSave={save}
              onCancel={clearForm}
            />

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
                        {status(a) !== 'over' && (
                          <span className={status(a) === 'live' ? PILL_EMERALD : PILL_GOLD}>
                            {status(a) === 'live' ? 'Active' : 'Starts later'}
                          </span>
                        )}
                      </p>
                      <p className="text-white/70 text-xs truncate">{a.body}</p>
                      <p className="text-white/70 text-xs mt-0.5 break-words">
                        {new Date(a.createdAt).toLocaleString()}, {a.createdBy}
                        {`, for ${a.country ? countryName(a.country, 'en') : 'everyone'}`}
                        {a.startsAt && `, starts ${new Date(a.startsAt).toLocaleString()}`}
                        {a.expiresAt && `, ends ${new Date(a.expiresAt).toLocaleString()}`}
                        {a.titleBn && ', with Bangla'}
                        {a.link && `, link ${a.link}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2 shrink-0 max-w-[50%]">
                      <button onClick={() => reopen(a)} className={BTN_SMALL}>
                        {t('adminBroadcast.reopen', 'Reopen as new')}
                      </button>
                      {status(a) !== 'over' && (
                        <button onClick={() => write(formOf(a), a._id)} className={BTN_SMALL}>
                          Edit
                        </button>
                      )}
                      {status(a) !== 'over' && (
                        <button onClick={() => stop(a)} className={BTN_SMALL}>
                          {status(a) === 'waiting' ? 'Do not show' : 'Deactivate'}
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
