import { useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { PRACTICE } from '../../practice/practiceMode.js';
import { SEARCH_MIN, useAdminFind } from '../../hooks/useAdminSearch.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { useAdminStore } from '../../store/useAdminStore.js';
import AdminDialog from './AdminDialog.js';
import { ADMIN_INPUT_SM } from './adminParts.js';
import { adminNavFor } from './adminNav.js';
import { QueryState } from './QueryState.js';

const KIND = {
  user: { label: 'Person', to: (id: string) => `/admin/users/${encodeURIComponent(id)}` },
  donation: { label: 'Donation', to: (id: string) => `/admin/sadaqah?id=${id}` },
  zikr: { label: 'Zikr request', to: (id: string) => `/admin/zikr-requests?id=${id}` },
  feedback: { label: 'Feedback', to: (id: string) => `/admin/feedback?id=${id}` },
};

/** Jump to a page, a person, a donation, a request or a message (N3). Opened
 *  with Ctrl K or Cmd K. What is typed never goes into an address. */
export default function AdminSearch({ onClose }: { onClose: () => void }) {
  const { role, ansarDomain } = useAdminStore();
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const text = typed.trim();
  const settled = useDebouncedValue(text);
  const query = useAdminFind(settled);
  const long = text.length >= SEARCH_MIN;

  const pages = [
    { to: '/admin', label: 'Home' },
    ...adminNavFor(role === 'servant', ansarDomain).flatMap((g) => g.pages),
    { to: '/admin/guide', label: 'Guide' },
    ...(PRACTICE ? [] : [{ to: '/admin/account', label: 'My account' }]),
  ]
    .filter((p) => p.label.toLowerCase().includes(text.toLowerCase()))
    .map((p) => ({ to: p.to, title: p.label, detail: '', label: 'Page' }));
  // Only what belongs to the text on screen, never to the text before it.
  const found =
    long && settled === text
      ? (query.data ?? []).map(({ kind, id, title, detail }) => ({
          to: KIND[kind].to(id),
          title,
          detail,
          label: KIND[kind].label,
        }))
      : [];
  const results = [...pages, ...found];
  const waiting = long && (settled !== text || query.isLoading);

  /** The arrows walk through the field and the results. */
  const walk = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const stops = [...(box.current?.querySelectorAll<HTMLElement>('input, a') ?? [])];
    stops[stops.indexOf(document.activeElement as HTMLElement) + step]?.focus();
  };

  return (
    <AdminDialog
      title="Search"
      icon={<MagnifyingGlassIcon className="w-5 h-5 text-brand-gold" aria-hidden="true" />}
      onClose={onClose}
      wide
    >
      <div ref={box} className="space-y-3">
        <input
          type="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            walk(e);
            const first = results[0];
            // While the answer is on its way, the first result may still change.
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && first && !waiting) {
              onClose();
              void navigate(first.to);
            }
          }}
          placeholder={
            role === 'servant'
              ? 'A page, name, email or transaction ID'
              : ansarDomain === 'sadaqah'
                ? 'A page, donor or transaction ID'
                : 'A page, request or message'
          }
          aria-label="Search the panel"
          autoComplete="off"
          spellCheck={false}
          className={`${ADMIN_INPUT_SM} w-full min-h-[44px]`}
        />
        <p role="status" className="text-xs text-white/70">
          {waiting
            ? 'Searching…'
            : results.length === 0
              ? !query.isError && 'Nothing found.'
              : 'Enter opens the first one.'}
        </p>
        {long && settled === text && query.isError && (
          <QueryState query={query} what="the results" />
        )}
        <ul aria-label="Results" className="max-h-[50vh] overflow-y-auto overscroll-contain">
          {results.map((r) => (
            <li key={r.to}>
              <Link
                to={r.to}
                onClick={onClose}
                onKeyDown={walk}
                className="flex min-h-[44px] items-center justify-between gap-3 rounded-control px-3 py-1.5 text-sm hover:bg-brand-surface focus:bg-brand-surface focus:outline focus:-outline-offset-2 focus:outline-brand-emerald"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-white">{r.title}</span>
                  {r.detail && (
                    <span className="block truncate text-xs text-white/70">{r.detail}</span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-white/70">{r.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AdminDialog>
  );
}
