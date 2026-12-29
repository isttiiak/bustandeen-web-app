import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import AnimatedBackground from '../AnimatedBackground.js';
import { SettingsRailArch } from './SettingsArch.js';
import { useSettingsRows, type SettingsRow } from './useSettingsRows.js';

function RailLink({ row, danger }: { row: SettingsRow; danger?: boolean }) {
  const { Icon, tone = 'text-brand-emerald' } = row;
  return (
    <NavLink
      to={row.to}
      end
      className={({ isActive }) =>
        `flex items-center gap-3 min-h-[44px] rounded-control border px-3 py-2 text-sm font-semibold leading-snug transition-colors ${
          isActive
            ? 'border-brand-gold/40 bg-brand-surface text-white shadow-elev-1'
            : `border-transparent hover:bg-brand-surface/60 ${danger ? '' : 'text-white/80 hover:text-white'}`
        } ${danger ? 'text-red-400' : ''}`
      }
    >
      <Icon className={`w-5 h-5 shrink-0 ${danger ? 'text-red-400' : tone}`} aria-hidden="true" />
      {row.title}
    </NavLink>
  );
}

function RailGroup({ title, rows }: { title: string; rows: SettingsRow[] }) {
  if (!rows.length) return null;
  return (
    <div>
      <p className="px-3 mb-1.5 font-display text-[13px] font-bold text-brand-gold">{title}</p>
      <div className="grid gap-0.5">
        {rows.map((row) => (
          <RailLink key={row.to} row={row} />
        ))}
      </div>
    </div>
  );
}

/** Every page of Settings beside the one that is open. From 1024px; a phone has the list. */
function SettingsRail() {
  const { t } = useTranslation();
  const { location, app, library, data, erase } = useSettingsRows();
  const everyday = {
    to: '/settings',
    Icon: AdjustmentsHorizontalIcon,
    title: t('settings.main.everyday'),
  };
  return (
    <aside className="hidden lg:block">
      <SettingsRailArch />
      <nav aria-label={t('settings.title')} className="mt-6 grid gap-5">
        <RailLink row={everyday} />
        <RailGroup
          title={t('settings.main.app')}
          rows={[location, ...app, ...(library ? [library] : [])]}
        />
        <RailGroup title={t('settings.main.data')} rows={data} />
        {erase && (
          <div className="border-t border-brand-border pt-3">
            <RailLink row={erase} danger />
          </div>
        )}
      </nav>
    </aside>
  );
}

/** The frame of Settings: one column on a phone, the rail and the open page on a wide screen. */
export function SettingsShell({ children }: { children: ReactNode }) {
  return (
    <AnimatedBackground variant="dark">
      <div className="px-4 pt-3 pb-16 sm:p-6 lg:px-8 lg:py-10">
        <div className="mx-auto max-w-2xl lg:max-w-[1080px] lg:grid lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-10 lg:items-start">
          <SettingsRail />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </AnimatedBackground>
  );
}
