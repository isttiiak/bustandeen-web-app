import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useDeleteLibraryItem,
  useUpdateLibraryItem,
  type GlobalLibraryItem,
} from '../../hooks/useAdminZikr.js';
import { askAdmin } from '../../store/useAdminConfirmStore.js';
import { focusField } from '../../utils/focusField.js';
import { entryOf, zikrEntryErrors } from '../../utils/zikrEntry.js';
import { BTN_PRIMARY } from '../bustanStyles.js';
import { categoryLabel } from '../../utils/zikrCategories.js';
import { ARABIC_TEXT, BTN_DANGER, BTN_SMALL } from './adminParts.js';
import { CategorySelect } from './CategorySelect.js';
import { ZikrEntryFields } from './ZikrEntryFields.js';

/** Mounted when Edit is pressed, so it always starts from the entry as it is now. */
function LibraryItemForm({ item, onClose }: { item: GlobalLibraryItem; onClose: () => void }) {
  const { t } = useTranslation();
  const update = useUpdateLibraryItem();
  const [form, setForm] = useState(() => entryOf(item));
  const [category, setCategory] = useState(item.category);
  const [tried, setTried] = useState(false);
  const id = `library-${item._id}`;

  const save = () => {
    setTried(true);
    const [first] = Object.keys(zikrEntryErrors(form));
    if (first) return focusField(document.getElementById(`${id}-${first}`));
    update.mutate({ id: item._id, ...form, category }, { onSuccess: onClose });
  };

  return (
    <div className="space-y-2 border-b border-brand-border/60 pb-3 last:border-0 last:pb-0">
      <ZikrEntryFields
        id={id}
        value={form}
        errors={tried ? zikrEntryErrors(form) : {}}
        onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
      />
      <CategorySelect value={category} onChange={setCategory} />
      <div className="flex gap-2">
        <button onClick={save} disabled={update.isPending} className={BTN_PRIMARY}>
          {update.isPending ? '…' : t('adminSadaqah.save', 'Save')}
        </button>
        <button onClick={onClose} className={BTN_SMALL}>
          {t('adminZikr.cancel', 'Cancel')}
        </button>
      </div>
    </div>
  );
}

export function LibraryItemRow({ item }: { item: GlobalLibraryItem }) {
  const { t } = useTranslation();
  const del = useDeleteLibraryItem();
  const [editing, setEditing] = useState(false);
  if (editing) return <LibraryItemForm item={item} onClose={() => setEditing(false)} />;
  return (
    <div className="flex items-start justify-between gap-3 border-b border-brand-border/60 pb-3 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-white font-bold text-sm">{item.name}</p>
        <p dir="rtl" lang="ar" className={`${ARABIC_TEXT} text-start`}>
          {item.arabic}
        </p>
        <p className="text-white/70 text-xs">{item.meaning}</p>
        <p className="text-white/70 text-xs mt-0.5">{categoryLabel(item.category)}</p>
      </div>
      <div className="flex gap-2 shrink-0">
        <button onClick={() => setEditing(true)} className={BTN_SMALL}>
          {t('adminSadaqah.edit', 'Edit')}
        </button>
        <button
          onClick={async () => {
            const yes = await askAdmin({
              title: `Delete "${item.name}"?`,
              message: 'It leaves the public library for good. This cannot be undone.',
              confirmLabel: 'Delete',
              danger: true,
            });
            if (yes) del.mutate(item._id);
          }}
          className={BTN_DANGER}
        >
          {t('adminSadaqah.delete', 'Delete')}
        </button>
      </div>
    </div>
  );
}
