import type { ComponentProps } from 'react';
import Switch from '../Switch.js';

/** One on/off row of the Quran settings drawer: title, a line of help, a switch. */
export function SettingsToggleCard({
  title,
  description,
  checked,
  onChange,
  tone,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  tone: ComponentProps<typeof Switch>['tone'];
}) {
  return (
    <div className="rounded-card border border-brand-border bg-brand-surface/50 shadow-elev-1 p-4">
      <label className="flex items-center justify-between gap-3 cursor-pointer">
        <div>
          <p className="text-white text-sm font-bold">{title}</p>
          <p className="text-white/70 text-[11px] mt-0.5">{description}</p>
        </div>
        <Switch
          tone={tone}
          size="sm"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
      </label>
    </div>
  );
}
