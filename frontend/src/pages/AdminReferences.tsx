import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardDocumentCheckIcon } from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import Seo from '../components/Seo.js';
import { AdminTitle, BTN_SMALL } from '../components/admin/adminParts.js';
import { BTN_PRIMARY, CARD } from '../components/bustanStyles.js';
import {
  mappedReferences,
  type ManualCheck,
  type ManualStatus,
  type MappedReference,
} from '../data/references/referenceExport.js';
import {
  useAdminReferenceChecks,
  useClearReferenceCheck,
  useSaveReferenceCheck,
} from '../hooks/useReferenceChecks.js';
import { publicSiteUrl } from '../utils/siteLinks.js';
import { serverReason } from '../utils/adminErrors.js';
import { focusField } from '../utils/focusField.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import { useListFilters } from '../hooks/useListFilters.js';
import { AdminPager } from '../components/admin/AdminPager.js';
import { Choice } from '../components/admin/Choice.js';
import { FieldError } from '../components/admin/FieldError.js';
import { QueryState } from '../components/admin/QueryState.js';

// Manual checks on the reference map (/references), the Servant and the
// general Ansar. A change
// saves to the server at once (ReferenceCheck, audit-logged with the values
// before and after) and shows on the public page within a minute. The
// reference list itself ships with the code (data/references/registry.ts).

// Kept per account: two admins may share a browser, and the name is public.
const byKey = (email: string | null) => `bustandeen_admin_reference_by:${email ?? ''}`;
const FIELD =
  'min-h-[44px] px-3 py-2 rounded-control bg-brand-surface border border-brand-border text-white text-sm placeholder:text-white/70 focus:outline-none focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/30';
const STATUSES: { value: ManualStatus; label: string }[] = [
  { value: 'source-verified', label: 'Checked at the source' },
  { value: 'scholar-confirmed', label: 'Confirmed by a scholar' },
  { value: 'needs-correction', label: 'Needs correction' },
];

const PAGE_SIZE = 25;
const FILTERS = {
  show: ['unchecked', 'source-verified', 'scholar-confirmed', 'needs-correction', 'all'],
} as const;
const SHOWS = [
  ['unchecked', 'Not checked yet'],
  ['source-verified', 'Checked at the source'],
  ['scholar-confirmed', 'Confirmed by a scholar'],
  ['needs-correction', 'Needs correction'],
  ['all', 'All references'],
] as const;

/** Today in the admin's own calendar (the day the check was made). */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** "Confirmed by a scholar" is saved only with that scholar's own name. */
function ScholarName({
  onSave,
  onCancel,
}: {
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <form
      noValidate
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) return onSave(name.trim());
        setMissing(true);
        ref.current?.focus();
      }}
    >
      <label htmlFor="scholar-name" className="block text-xs text-white/80">
        Name of the scholar who confirmed it (shown on the public page)
      </label>
      <input
        id="scholar-name"
        ref={ref}
        value={name}
        maxLength={80}
        onChange={(e) => {
          setName(e.target.value);
          setMissing(false);
        }}
        aria-required
        aria-invalid={missing}
        aria-describedby={missing ? 'scholar-name-error' : undefined}
        className={`${FIELD} w-full ${missing ? '!border-red-400' : ''}`}
      />
      <FieldError id="scholar-name-error">
        {missing ? "Enter the scholar's name. Nothing was saved." : undefined}
      </FieldError>
      <div className="flex gap-2">
        <button type="submit" className={BTN_PRIMARY}>
          Save
        </button>
        <button type="button" onClick={onCancel} className={BTN_SMALL}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function AdminReferences() {
  const { t } = useTranslation();
  const checksQuery = useAdminReferenceChecks();
  const checks = checksQuery.data;
  const save = useSaveReferenceCheck();
  const clear = useClearReferenceCheck();
  const email = useAdminStore((s) => s.email);
  const displayName = useAdminStore((s) => s.displayName);
  const [by, setBy] = useState(() => localStorage.getItem(byKey(email)) || displayName || '');
  const [nameMissing, setNameMissing] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  /** The reference waiting for its scholar's name. */
  const [scholarFor, setScholarFor] = useState<string | null>(null);
  const [query, setQuery] = useAdminDraft('reference-search', '');
  const { filters, page, setFilters, setPage } = useListFilters(FILTERS);
  const { show } = filters;

  // No list until the saved checks are known: without them every reference
  // looks unchecked, and marking one would overwrite the real check.
  const all = useMemo(() => (checks ? mappedReferences(checks) : []), [checks]);
  const marked = all.filter((r) => r.manual).length;
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (r) =>
      (show === 'all' || (r.manual?.status ?? 'unchecked') === show) &&
      (!q || `${r.citation} ${r.purpose} ${r.id}`.toLowerCase().includes(q))
  );

  // A new check, made today by the person named. Nobody is named by default.
  const mark = (r: MappedReference, status: ManualStatus, who: string) => {
    const note = r.manual?.note;
    save.mutate({ refId: r.id, status, by: who, date: today(), ...(note ? { note } : {}) });
  };

  const choose = (r: MappedReference, status: ManualStatus) => {
    setScholarFor(null);
    if (status === 'scholar-confirmed') return setScholarFor(r.id);
    if (by.trim()) return mark(r, status, by.trim());
    setNameMissing(true);
    focusField(nameRef.current);
  };

  // Public at once, in a scholar's name: read back before it is saved.
  const askToConfirm = async (r: MappedReference, scholar: string) => {
    const yes = await askAdmin({
      title: 'Show this as confirmed by a scholar?',
      message: `The public page will say that ${scholar} confirmed ${r.citation}. Only if they told you so.`,
      confirmLabel: 'Confirmed by them',
    });
    if (!yes) return;
    setScholarFor(null);
    mark(r, 'scholar-confirmed', scholar);
  };

  const askToClear = async (r: MappedReference) => {
    const yes = await askAdmin({
      title: 'Clear this check?',
      message: `${r.citation} will show "Manual check: not yet" on the public page again. The audit log keeps what it was.`,
      confirmLabel: 'Clear the check',
      danger: true,
    });
    if (yes) clear.mutate(r.id);
  };

  // A note adds to the check that was made: its name and date stay.
  const saveNote = (r: MappedReference, check: ManualCheck, text: string) => {
    const note = text.trim();
    const { status, by: who, date } = check;
    save.mutate({ refId: r.id, status, by: who, date, ...(note ? { note } : {}) });
  };

  const onPage = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const error = save.error ?? clear.error;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminReferences.seoTitle', 'Reference checks')}
        description="Internal dashboard."
        path="/admin/references"
        index={false}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        <AdminTitle
          icon={ClipboardDocumentCheckIcon}
          title={t('adminReferences.title', 'Reference checks')}
          subtitle={t(
            'adminReferences.subtitle',
            'Open the source yourself or ask a scholar, then mark the reference. It saves at once and shows on the public reference map.'
          )}
        />

        <section className={`${CARD} p-4 space-y-3 text-sm text-white/80`}>
          <div>
            <label htmlFor="reference-by" className="block text-xs mb-1">
              Checked by (your name, shown on the public page)
            </label>
            <input
              id="reference-by"
              ref={nameRef}
              value={by}
              maxLength={80}
              onChange={(e) => {
                setBy(e.target.value);
                setNameMissing(false);
                localStorage.setItem(byKey(email), e.target.value);
              }}
              aria-required
              aria-invalid={nameMissing}
              aria-describedby={nameMissing ? 'reference-by-error' : undefined}
              className={`${FIELD} w-full ${nameMissing ? '!border-red-400' : ''}`}
            />
            <FieldError id="reference-by-error">
              {nameMissing ? 'Enter your name first. Nothing was saved.' : undefined}
            </FieldError>
          </div>
          <p className="text-xs text-white/70">
            {checks && `${marked} of ${all.length} references checked by hand. `}
            <a
              href={`${publicSiteUrl().replace(/\/$/, '')}/references`}
              className="inline-flex items-center min-h-[44px] underline"
            >
              Open the public page
            </a>
          </p>
          <QueryState query={checksQuery} what="the saved checks" />
          {error && (
            <p className="text-xs text-red-400" role="alert">
              Not saved. {serverReason(error) ?? 'Please try again.'}
            </p>
          )}
        </section>

        <div className="flex flex-wrap gap-2 items-end">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (page > 1) setPage(1);
            }}
            placeholder="Search citation, purpose or id"
            aria-label="Search references"
            className={`${FIELD} flex-1 min-w-[220px]`}
          />
          <Choice
            label="Show"
            value={show}
            options={SHOWS}
            onChange={(next) => setFilters({ show: next })}
          />
        </div>

        {checks && (
          <p role="status" className="text-xs text-white/70">
            {shown.length === 0
              ? 'Nothing here.'
              : `${shown.length} reference${shown.length === 1 ? '' : 's'}`}
          </p>
        )}
        <ul className="space-y-2">
          {onPage.map((r) => {
            const m = r.manual;
            const busy =
              (save.isPending && save.variables?.refId === r.id) ||
              (clear.isPending && clear.variables === r.id);
            return (
              <li key={r.id} className={`${CARD} p-3 space-y-2`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    {r.url ? (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center min-h-[44px] text-white font-bold text-base underline underline-offset-2"
                      >
                        {r.citation}
                      </a>
                    ) : (
                      <p className="text-white font-bold text-sm">{r.citation}</p>
                    )}
                    <p className="text-white/70 text-xs mt-0.5">
                      {r.grade ? `${r.grade} · ` : ''}desk: {r.desk}
                      {busy && <span className="text-brand-gold"> · saving</span>}
                    </p>
                  </div>
                  <select
                    value={scholarFor === r.id ? 'scholar-confirmed' : (m?.status ?? '')}
                    disabled={busy}
                    onChange={(e) => {
                      const v = e.target.value as ManualStatus | '';
                      if (v) choose(r, v);
                      else {
                        setScholarFor(null);
                        if (m) void askToClear(r);
                      }
                    }}
                    aria-label={`Manual check for ${r.citation}`}
                    className={FIELD}
                  >
                    <option value="">Not checked</option>
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                {scholarFor === r.id && (
                  <ScholarName
                    onCancel={() => setScholarFor(null)}
                    onSave={(name) => void askToConfirm(r, name)}
                  />
                )}
                <p className="text-white/80 text-xs leading-relaxed">{r.purpose}</p>
                {r.deskNote && <p className="text-white/70 text-xs">{r.deskNote}</p>}
                {r.places.length > 0 && (
                  <p className="text-white/70 text-xs">
                    Shown in:{' '}
                    {r.places
                      .map((p) => `${p.page} › ${p.section}${p.item ? ` › ${p.item}` : ''}`)
                      .join(' · ')}
                  </p>
                )}
                {m && (
                  <>
                    <input
                      key={`${r.id}-${m.date}-${m.note ?? ''}`}
                      defaultValue={m.note ?? ''}
                      onBlur={(e) => {
                        if (e.target.value.trim() !== (m.note ?? '')) {
                          saveNote(r, m, e.target.value);
                        }
                      }}
                      placeholder="Note: what you checked, which edition, the scholar's words"
                      aria-label={`Note for ${r.citation}`}
                      className={`${FIELD} w-full`}
                    />
                    <p className="text-[11px] text-white/70">
                      {m.by} · {m.date}
                      {checks?.[r.id]?.savedBy && ` · last saved by ${checks[r.id]?.savedBy}`}
                    </p>
                  </>
                )}
                {r.files.length > 0 && (
                  <details className="text-[11px] text-white/70">
                    <summary className="cursor-pointer min-h-[44px] flex items-center">
                      Code files ({r.files.length})
                    </summary>
                    <ul className="font-mono break-all space-y-0.5 pb-1">
                      {r.files.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
        <AdminPager
          page={page}
          total={checks ? shown.length : undefined}
          limit={PAGE_SIZE}
          onPage={setPage}
        />
      </div>
    </AnimatedBackground>
  );
}
