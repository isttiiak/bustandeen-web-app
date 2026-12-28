import { useState } from 'react';
import {
  useDeleteReplyTemplate,
  useReplyTemplates,
  useSaveReplyTemplate,
  type ReplyTemplate,
} from '../../hooks/useReplyTemplates.js';
import { askAdmin } from '../../store/useAdminConfirmStore.js';
import { useAdminStore } from '../../store/useAdminStore.js';
import { fillTemplate, type ReplyLang } from '../../utils/replyTemplate.js';
import { BTN_PRIMARY } from '../bustanStyles.js';
import AdminDialog from './AdminDialog.js';
import { ADMIN_INPUT_SM, BTN_DANGER, BTN_SMALL } from './adminParts.js';
import { FieldError } from './FieldError.js';
import { QueryState } from './QueryState.js';

const LANGUAGES = [
  ['en', 'English'],
  ['bn', 'Bangla'],
] as const;
const NEW = { title: '', en: '', bn: '' };
type Draft = typeof NEW & { _id?: string };

function TemplateForm({ start, onClose }: { start: Draft; onClose: () => void }) {
  const save = useSaveReplyTemplate();
  const [form, setForm] = useState(start);
  const [tried, setTried] = useState(false);
  const noTitle = tried && !form.title.trim();
  const noText = tried && !form.en.trim() && !form.bn.trim();

  const submit = () => {
    setTried(true);
    if (!form.title.trim() || !(form.en.trim() || form.bn.trim())) return;
    save.mutate(form, { onSuccess: onClose });
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="template-title" className="block text-xs text-white/70 mb-1">
          Name of this reply (only for the team)
        </label>
        <input
          id="template-title"
          value={form.title}
          maxLength={100}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          aria-invalid={noTitle}
          aria-describedby={noTitle ? 'template-title-error' : undefined}
          className={`${ADMIN_INPUT_SM} w-full`}
        />
        <FieldError id="template-title-error">{noTitle ? 'Enter a name.' : undefined}</FieldError>
      </div>
      {LANGUAGES.map(([lang, label]) => (
        <div key={lang}>
          <label htmlFor={`template-${lang}`} className="block text-xs text-white/70 mb-1">
            Text in {label}
          </label>
          <textarea
            id={`template-${lang}`}
            lang={lang}
            value={form[lang]}
            maxLength={4000}
            rows={5}
            onChange={(e) => setForm({ ...form, [lang]: e.target.value })}
            aria-invalid={noText}
            aria-describedby={noText ? 'template-text-error' : 'template-hint'}
            className={`${ADMIN_INPUT_SM} w-full`}
          />
        </div>
      ))}
      <FieldError id="template-text-error">
        {noText ? 'Write the reply in at least one language.' : undefined}
      </FieldError>
      <p id="template-hint" className="text-xs text-white/70">
        Write {'{{name}}'} where the person&apos;s name belongs.
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={submit} disabled={save.isPending} className={BTN_PRIMARY}>
          {save.isPending ? '…' : 'Save'}
        </button>
        <button type="button" onClick={onClose} className={BTN_SMALL}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function ManageDialog({ onClose }: { onClose: () => void }) {
  const query = useReplyTemplates();
  const remove = useDeleteReplyTemplate();
  const isServant = useAdminStore((s) => s.role) === 'servant';
  const [editing, setEditing] = useState<Draft | null>(null);

  const askToDelete = async (template: ReplyTemplate) => {
    const yes = await askAdmin({
      title: `Delete "${template.title}"?`,
      message: 'It is deleted for the whole team. Replies already sent stay as they are.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (yes) remove.mutate(template._id);
  };

  if (editing)
    return (
      // Escape must not throw away what was written; Cancel closes the form.
      <AdminDialog title={editing._id ? 'Edit reply' : 'New reply'} onClose={() => {}} wide>
        <TemplateForm start={editing} onClose={() => setEditing(null)} />
      </AdminDialog>
    );
  return (
    <AdminDialog title="Saved replies" onClose={onClose} wide>
      <div className="flex gap-2">
        <button type="button" onClick={() => setEditing(NEW)} className={BTN_PRIMARY}>
          New reply
        </button>
        <button type="button" onClick={onClose} className={BTN_SMALL}>
          Close
        </button>
      </div>
      <QueryState
        query={query}
        what="the saved replies"
        empty={query.data?.length === 0 && 'None yet. Save an answer you write often.'}
      />
      <ul className="space-y-2">
        {query.data?.map((template) => (
          <li
            key={template._id}
            className="flex items-start justify-between gap-3 border-t border-brand-border/60 pt-2"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-white break-words">{template.title}</p>
              <p className="text-xs text-white/70 line-clamp-2">{template.en || template.bn}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button type="button" onClick={() => setEditing(template)} className={BTN_SMALL}>
                Edit
              </button>
              {isServant && (
                <button
                  type="button"
                  onClick={() => void askToDelete(template)}
                  className={BTN_DANGER}
                >
                  Delete
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </AdminDialog>
  );
}

/** Above a reply box: puts a saved reply in it, with the person's name. */
export function ReplyTemplates({
  name,
  onInsert,
}: {
  name: string;
  onInsert: (text: string, lang: ReplyLang) => void;
}) {
  const query = useReplyTemplates();
  const [managing, setManaging] = useState(false);
  const templates = query.data ?? [];

  const insert = (choice: string) => {
    const [id, lang] = choice.split(':');
    const template = templates.find((t) => t._id === id);
    const chosen = lang === 'bn' ? 'bn' : 'en';
    if (template) onInsert(fillTemplate(template[chosen], name), chosen);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {templates.length > 0 && (
        <select
          // Always back on the first line: choosing is an action, not a setting.
          value=""
          onChange={(e) => insert(e.target.value)}
          aria-label="Insert a saved reply"
          className={`${ADMIN_INPUT_SM} max-w-full`}
        >
          <option value="">Insert a saved reply…</option>
          {templates.flatMap((template) =>
            LANGUAGES.filter(([lang]) => template[lang]).map(([lang, label]) => (
              <option key={`${template._id}:${lang}`} value={`${template._id}:${lang}`}>
                {template.title} ({label})
              </option>
            ))
          )}
        </select>
      )}
      <QueryState query={query} what="the saved replies" />
      <button type="button" onClick={() => setManaging(true)} className={BTN_SMALL}>
        Saved replies
      </button>
      {managing && <ManageDialog onClose={() => setManaging(false)} />}
    </div>
  );
}
