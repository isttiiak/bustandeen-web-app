import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { CheckIcon, UsersIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import {
  ADMIN_INPUT_SM,
  AdminTitle,
  BTN_SMALL,
  OPTION_CHIP,
} from '../components/admin/adminParts.js';
import { OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import { AdminTable } from '../components/admin/AdminTable.js';
import { useAdminUserCountries, useAdminUserList } from '../hooks/useAdminUsers.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useListFilters } from '../hooks/useListFilters.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import { dayStartIso } from '../utils/listAddress.js';
import { QueryState } from '../components/admin/QueryState.js';
import { AdminPager } from '../components/admin/AdminPager.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (iso: string): number =>
  Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS));

type Option = readonly [value: string, label: string];

const SORTS = [
  ['newest', 'Recently joined'],
  ['inactive', 'Most inactive first'],
] as const;
const SHOWS = [
  ['all', 'Everyone'],
  ['disabled', 'Disabled accounts'],
  ['staff', 'Staff logins'],
  ['neverWelcomed', 'Never sent a welcome email'],
] as const;
const GENDERS = [
  ['', 'Everyone'],
  ['brother', 'Brothers'],
  ['sister', 'Sisters'],
  ['notSet', 'Not set'],
] as const;
const INACTIVE = [
  ['', 'Any time'],
  ['30', '30 days or more'],
  ['60', '60 days or more'],
  ['90', '90 days or more'],
] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const FILTERS = {
  sort: ['newest', 'inactive'],
  show: ['all', 'disabled', 'staff', 'neverWelcomed'],
  gender: ['', 'brother', 'sister', 'notSet'],
  inactive: ['', '30', '60', '90'],
  country: /^.{1,100}$/,
  from: DAY,
  to: DAY,
} as const;

const COLUMNS = ['Email', 'Name', 'Location', 'Joined', 'Last active', 'Welcomed'].map((label) => ({
  label,
}));
const FILTER_LABEL = 'block min-w-0 space-y-1 text-xs text-white/70';

function Choice<const O extends readonly Option[]>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: O;
  onChange: (value: O[number][0]) => void;
}) {
  return (
    <label className={FILTER_LABEL}>
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${ADMIN_INPUT_SM} w-full`}
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function AdminUsers() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { search: address } = useLocation();
  // A name or an email address, so it stays in memory.
  const [search, setSearch] = useAdminDraft('users-search', '');
  const { filters, page, setFilters, setPage } = useListFilters(FILTERS);
  const { data: countries } = useAdminUserCountries();
  const limit = 25;
  const query = useAdminUserList(
    {
      search: useDebouncedValue(search.trim()),
      sort: filters.sort,
      show: filters.show,
      gender: filters.gender,
      country: filters.country,
      inactiveDays: filters.inactive,
      joinedFrom: dayStartIso(filters.from),
      joinedBefore: dayStartIso(filters.to, 1),
    },
    page,
    limit
  );
  const data = query.data;

  const filtered =
    !!search ||
    filters.show !== 'all' ||
    !!(filters.gender || filters.country || filters.inactive || filters.from || filters.to);
  const clearAll = () => {
    setSearch('');
    setFilters({ show: 'all', gender: '', country: '', inactive: '', from: '', to: '' });
  };

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminUsers.seoTitle', 'User Management')}
        description="Internal dashboard."
        path="/admin/users"
        index={false}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={UsersIcon}
          title={t('adminUsers.title', 'Users')}
          subtitle={t('adminUsers.subtitle', 'Find a person and see their account.')}
        />

        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (page > 1) setPage(1);
              }}
              placeholder={t('adminUsers.searchPlaceholder', 'Search name, email or uid…')}
              aria-label={t('adminUsers.searchPlaceholder', 'Search name, email or uid…')}
              className={`${ADMIN_INPUT_SM} w-full max-w-xs`}
            />
            {SORTS.map(([value, label]) => (
              <button
                key={value}
                onClick={() => setFilters({ sort: value })}
                aria-pressed={filters.sort === value}
                className={`${OPTION_CHIP} ${filters.sort === value ? OPTION_ON : OPTION_OFF}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-2">
            <Choice
              label="Show"
              value={filters.show}
              options={SHOWS}
              onChange={(show) => setFilters({ show })}
            />
            <Choice
              label="Brothers or sisters"
              value={filters.gender}
              options={GENDERS}
              onChange={(gender) => setFilters({ gender })}
            />
            <Choice
              label="Country"
              value={filters.country}
              options={[
                ['', 'Every country'],
                // Also before the list has loaded, and if it fails to.
                ...[...new Set([...(countries ?? []), filters.country])]
                  .filter(Boolean)
                  .map((c) => [c, c] as const),
              ]}
              onChange={(country) => setFilters({ country })}
            />
            <Choice
              label="Not seen for"
              value={filters.inactive}
              options={INACTIVE}
              onChange={(inactive) => setFilters({ inactive })}
            />
            <label className={FILTER_LABEL}>
              Joined from
              <input
                type="date"
                value={filters.from}
                max={filters.to || undefined}
                onChange={(e) => setFilters({ from: e.target.value })}
                className={`${ADMIN_INPUT_SM} w-full`}
              />
            </label>
            <label className={FILTER_LABEL}>
              Joined until
              <input
                type="date"
                value={filters.to}
                min={filters.from || undefined}
                onChange={(e) => setFilters({ to: e.target.value })}
                className={`${ADMIN_INPUT_SM} w-full`}
              />
            </label>
          </div>
          <div className="flex items-center gap-3 min-h-[2rem]">
            <p role="status" className="text-xs text-white/70">
              {query.isPlaceholderData
                ? 'Searching…'
                : data &&
                  `${data.total.toLocaleString()} ${data.total === 1 ? 'person' : 'people'}`}
            </p>
            {filtered && (
              <button type="button" onClick={clearAll} className={BTN_SMALL}>
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="rounded-card border border-brand-border bg-brand-deep shadow-elev-2 overflow-hidden">
          <AdminTable label="Users" columns={COLUMNS}>
            <QueryState
              query={query}
              what="the users"
              colSpan={6}
              empty={data?.users.length === 0 && t('adminUsers.empty', 'No users found.')}
            />
            {data?.users.map((u) => {
              const inactiveDays = daysAgo(u.lastActiveAt || u.createdAt);
              return (
                <tr
                  key={u.uid}
                  onClick={() => navigate(`/admin/users/${u.uid}`, { state: { list: address } })}
                  className="border-b border-brand-border/60 last:border-0 hover:bg-brand-surface/50 cursor-pointer"
                >
                  <td className="px-3 py-2 text-white/80">
                    {/* The row is only a bigger target for the mouse. */}
                    <Link
                      to={`/admin/users/${u.uid}`}
                      state={{ list: address }}
                      onClick={(e) => e.stopPropagation()}
                      className="hover:text-white underline underline-offset-2 decoration-brand-border hover:decoration-current"
                    >
                      {u.email || t('adminUsers.noEmail', '(no email)')}
                    </Link>
                    {u.admin && (
                      <span
                        title={`${u.admin.role}${u.admin.active ? '' : ', inactive'}`}
                        className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-brand-gold/15 text-brand-gold"
                      >
                        {t('adminUsers.adminBadge', 'Admin')}
                      </span>
                    )}
                  </td>
                  <td data-label="Name" className="px-3 py-2 text-white/70">
                    {u.displayName || [u.firstName, u.lastName].filter(Boolean).join(' ') || '-'}
                  </td>
                  <td data-label="Location" className="px-3 py-2 text-white/70">
                    {[u.city, u.country].filter(Boolean).join(', ') || '-'}
                  </td>
                  <td data-label="Joined" className="px-3 py-2 text-white/70">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td
                    data-label="Last active"
                    className={`px-3 py-2 ${inactiveDays >= 30 ? 'text-brand-gold' : 'text-white/70'}`}
                  >
                    {t('adminUsers.daysAgo', '{{count}}d ago', { count: inactiveDays })}
                  </td>
                  <td data-label="Welcomed" className="px-3 py-2">
                    {u.disabled ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-red-400/15 text-red-400">
                        {t('adminUsers.disabled', 'Disabled')}
                      </span>
                    ) : u.welcomeEmailSentAt ? (
                      <CheckIcon
                        className="w-4 h-4 text-brand-emerald"
                        aria-label={t('adminUsers.welcomed', 'Welcomed')}
                      />
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              );
            })}
          </AdminTable>
        </div>

        <AdminPager page={page} total={data?.total} limit={limit} onPage={setPage} />
      </div>
    </AnimatedBackground>
  );
}
