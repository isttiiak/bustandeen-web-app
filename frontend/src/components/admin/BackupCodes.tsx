import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { BTN_SECONDARY } from '../bustanStyles.js';

/** A new set of backup codes, shown once, to copy or download. */
export function BackupCodes({ codes }: { codes: string[] }) {
  const { t } = useTranslation();
  const download = () => {
    const blob = new Blob(
      [`Bustandeen admin backup codes\nEach code works once.\n\n${codes.join('\n')}\n`],
      { type: 'text/plain' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bustandeen-admin-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 rounded-control bg-shade/20 p-3 font-mono text-sm text-white">
        {codes.map((c) => (
          <li key={c} className="text-center">
            {c}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard
              ?.writeText(codes.join('\n'))
              .then(() => toast.success(t('adminMfa.copied', 'Copied')));
          }}
          className={`${BTN_SECONDARY} flex-1`}
        >
          {t('adminMfa.copy', 'Copy')}
        </button>
        <button type="button" onClick={download} className={`${BTN_SECONDARY} flex-1`}>
          {t('adminMfa.download', 'Download')}
        </button>
      </div>
    </>
  );
}
