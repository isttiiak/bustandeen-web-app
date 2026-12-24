import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { deviceYmd } from '@bustandeen/core';
import { useAdminExport, type AdminExportKind } from '../../hooks/useAdminExport.js';
import { askAdmin } from '../../store/useAdminConfirmStore.js';
import { downloadBlob } from '../../utils/pdfFile.js';
import { BTN_SMALL } from './adminParts.js';

const HOLDS: Record<AdminExportKind, string> = {
  donations:
    'The file has the donations of the filter you chose, with names, email addresses and phone numbers. Keep it private, and delete it when you are done.',
  costs: 'The file has every recorded cost.',
  'audit-log':
    'The file has the entries of the filters you chose, with email addresses of the team. Keep it private.',
};

/** Downloads a list as CSV, with the filters on screen (N12). */
export function ExportButton({
  what,
  filters,
  search,
}: {
  what: AdminExportKind;
  filters?: Record<string, string | undefined>;
  search?: string;
}) {
  const { t } = useTranslation();
  const make = useAdminExport(what);
  const ask = async () => {
    const yes = await askAdmin({
      title: 'Download as CSV?',
      message: `${HOLDS[what]} The download is recorded in the audit log.`,
      confirmLabel: 'Download',
    });
    if (!yes) return;
    make.mutate(
      { filters, search },
      {
        onSuccess: ({ csv, rows, cut }) => {
          downloadBlob(
            new Blob([csv], { type: 'text/csv;charset=utf-8' }),
            `bustandeen-${what}-${deviceYmd()}.csv`
          );
          if (cut) {
            toast.error(
              t(
                'adminExport.cut',
                'Only the newest {{rows}} rows fit in one file. Use the filters to get the rest.',
                { rows }
              ),
              { duration: 10_000 }
            );
          } else {
            toast.success(t('adminExport.done', 'Rows in the file: {{rows}}', { rows }));
          }
        },
      }
    );
  };
  return (
    <button
      type="button"
      onClick={() => void ask()}
      disabled={make.isPending}
      className={`${BTN_SMALL} min-h-[38px]`}
    >
      <ArrowDownTrayIcon className="w-4 h-4" aria-hidden="true" />
      {make.isPending ? 'Preparing…' : 'Download CSV'}
    </button>
  );
}
