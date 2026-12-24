import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import { useAdminConfirmStore } from '../../store/useAdminConfirmStore.js';
import AdminDialog from './AdminDialog.js';

/** Shows the question askAdmin() is waiting on. Mounted once, in AdminLayout. */
export default function AdminConfirm() {
  const question = useAdminConfirmStore((s) => s.question);
  const settle = useAdminConfirmStore((s) => s.settle);
  const { pathname } = useLocation();

  // The browser's Back button leaves the page the question was about.
  useEffect(() => () => settle(false), [pathname, settle]);

  if (!question) return null;
  return (
    <AdminDialog role="alertdialog" title={question.title} onClose={() => settle(false)}>
      <p className="text-white/80 text-sm leading-relaxed break-words">{question.message}</p>
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={() => settle(false)}
          className={`${BTN_SECONDARY} flex-1 justify-center`}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => settle(true)}
          className={
            question.danger
              ? 'flex-1 min-h-[44px] px-4 rounded-control text-sm font-bold bg-red-400/15 border border-red-400/50 text-red-400 hover:bg-red-400/25 transition-colors'
              : `${BTN_PRIMARY} flex-1 justify-center`
          }
        >
          {question.confirmLabel}
        </button>
      </div>
    </AdminDialog>
  );
}
