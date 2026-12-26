import { useTranslation } from 'react-i18next';
import { CARD } from '../bustanStyles.js';
import { ADMIN_INPUT_SM } from './adminParts.js';
import { useAdminZikrLibrary } from '../../hooks/useAdminZikr.js';
import { QueryState } from './QueryState.js';
import { useAdminDraft } from '../../store/useAdminDraftStore.js';
import { searchLibrary } from '../../utils/librarySearch.js';
import { LibraryItemRow } from './LibraryItemRow.js';

/** The published entries, to search, correct or remove. Servant only. */
export function ZikrLibrary() {
  const { t } = useTranslation();
  const query = useAdminZikrLibrary();
  const [search, setSearch] = useAdminDraft('library-search', '');
  const shown = searchLibrary(query.data ?? [], search);

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-sm uppercase tracking-widest text-white/80">
        {t('adminZikrLibrary.title', 'Manage library')}
      </h2>
      <div className={`${CARD} p-4 space-y-3`}>
        <QueryState
          query={query}
          what="the library"
          empty={
            query.data?.length === 0 &&
            t('adminZikrLibrary.empty', 'No published library entries yet.')
          }
        />
        {!!query.data?.length && (
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, meaning or Arabic…"
              aria-label="Search the library"
              className={`${ADMIN_INPUT_SM} w-full max-w-xs`}
            />
            <p role="status" className="text-xs text-white/70">
              {shown.length} of {query.data.length}
            </p>
          </div>
        )}
        {shown.map((item) => (
          <LibraryItemRow key={item._id} item={item} />
        ))}
      </div>
    </section>
  );
}
