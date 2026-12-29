import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TrashIcon } from '@heroicons/react/24/outline';
import {
  BTN_DANGER,
  BTN_DANGER_QUIET,
  BTN_QUIET,
  FoldRow,
  SettingsGroup,
} from './settingsParts.js';
import { settingsPath } from './settingsPages.js';
import { useDangerRows } from './useDangerRows.js';
import { useScrollToHash } from '../../hooks/useScrollToHash.js';

const NUDGES = 'nudge-history';

/** Everything that erases data: one folded row per feature, each action behind a confirm. */
export function SettingsDangerZone() {
  const { t } = useTranslation();
  const { dangerGroups, dangerActionText, confirmTarget, setConfirmTarget, deleting, runDanger } =
    useDangerRows();
  // /settings/erase#nudge-history (the link in the nudge history) opens its group
  const nudgeHistoryRef = useScrollToHash(NUDGES);
  const [open, setOpen] = useState<string | null>(() =>
    window.location.hash === `#${NUDGES}` ? NUDGES : null
  );
  return (
    <>
      <p className="rounded-control bg-shade/20 px-3 py-2.5 text-white/85 text-xs leading-relaxed">
        {t('settings.dangerNote')}{' '}
        <Link
          to={settingsPath('backup')}
          className="font-bold text-brand-emerald underline underline-offset-2"
        >
          {t('settings.main.openBackup')}
        </Link>
      </p>
      <SettingsGroup title={t('settings.main.byPart')}>
        {dangerGroups.map((g) => (
          <div
            key={g.id}
            ref={g.id === NUDGES ? nudgeHistoryRef : undefined}
            id={g.id === NUDGES ? NUDGES : undefined}
          >
            <FoldRow
              Icon={g.Icon}
              tone={g.tone}
              title={g.title}
              open={open === g.id}
              onToggle={() => {
                setConfirmTarget(null);
                setOpen(open === g.id ? null : g.id);
              }}
            >
              {g.rows.map((row) => (
                <div
                  key={row.id}
                  className={`flex items-center gap-3 py-1.5 ${row.warning ? 'flex-wrap ' : ''}${row.sub ? 'pl-3 border-l-2 border-brand-border' : ''}`}
                >
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm ${row.sub ? 'text-white/85' : 'text-white font-semibold'}`}
                    >
                      {row.label}
                    </p>
                    <p className="text-white/75 text-xs leading-snug">{row.detail}</p>
                  </div>
                  {confirmTarget === row.id ? (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={() => void runDanger(row)}
                        disabled={deleting === row.id}
                        className={`${BTN_DANGER} min-h-[44px]`}
                      >
                        {deleting === row.id ? (
                          <span className="loading loading-spinner loading-xs" />
                        ) : (
                          t('settings.yesDoIt')
                        )}
                      </button>
                      <button
                        onClick={() => setConfirmTarget(null)}
                        className={`${BTN_QUIET} min-h-[44px]`}
                      >
                        {t('common.cancel')}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmTarget(row.id)}
                      aria-label={`${dangerActionText(row)}: ${row.label}`}
                      className={`${BTN_DANGER_QUIET} min-h-[44px] shrink-0`}
                    >
                      <TrashIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      {dangerActionText(row)}
                    </button>
                  )}
                  {row.warning && confirmTarget === row.id && (
                    <p className="basis-full text-white/85 text-xs leading-relaxed">
                      {row.warning}
                    </p>
                  )}
                </div>
              ))}
            </FoldRow>
          </div>
        ))}
      </SettingsGroup>
    </>
  );
}
