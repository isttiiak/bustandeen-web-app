import { useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { translateSalatName } from '@bustandeen/core';
import { CheckIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { PrayerGlyph } from '../icons/IslamicIcons.js';
import { STATUS_STYLE } from './salatParts.js';

// Discreet mode: an excused prayer has nothing to change, so every Done prayer is this same
// short row (owner, 2026-12-27). Nothing here may differ between the two before the tap, for
// the eye or for a screen reader.

const ROW = 'w-full rounded-card border shadow-elev-1 p-3 flex items-center gap-3 text-left';

function NameAndGlyph({ id, name, tone }: { id: string; name: string; tone: string }) {
  const { t } = useTranslation();
  return (
    <>
      <span
        className={`w-10 h-10 max-[359px]:hidden shrink-0 rounded-full border border-brand-border flex items-center justify-center ${tone}`}
      >
        <PrayerGlyph id={id} className="w-5 h-5" />
      </span>
      <span className={`flex-1 min-w-0 font-bold text-sm ${tone}`}>
        {translateSalatName(id, name, t)}
      </span>
    </>
  );
}

/** A Done prayer. A tap opens it (`onOpen`), or says that there is nothing to change. */
export function DiscreetDoneRow({
  id,
  name,
  onOpen,
}: {
  id: string;
  name: string;
  onOpen?: () => void;
}) {
  const { t } = useTranslation();
  const [told, setTold] = useState(false);
  const style = STATUS_STYLE.completed;

  const tap = (e: MouseEvent<HTMLButtonElement>) => {
    if (!onOpen) return setTold(!told);
    // The full card takes this row's place: keep the keyboard there.
    const row = e.currentTarget.parentElement;
    const list = row?.parentElement;
    const at = row && list ? [...list.children].indexOf(row) : -1;
    onOpen();
    requestAnimationFrame(() =>
      list?.children[at]?.querySelector<HTMLElement>('button[aria-expanded]')?.focus()
    );
  };

  return (
    <div data-testid={`prayer-row-${id}`}>
      <button
        type="button"
        onClick={tap}
        aria-expanded={told}
        className={`${ROW} ${style.bg} ${style.border}`}
      >
        <NameAndGlyph id={id} name={name} tone={style.text} />
        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-control text-xs font-bold border bg-brand-emerald-dim border-brand-emerald-dim text-on-color shadow-elev-1">
          <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />
          {t('salatTracker.done', 'Done')}
        </span>
      </button>
      <p role="status" className={told ? 'px-4 pt-2 pb-1 text-white/70 text-xs' : 'sr-only'}>
        {told && t('salatTracker.nothingToChange')}
      </p>
    </div>
  );
}

/** A prayer whose time has not begun, excused or not. */
export function DiscreetNotYetRow({ id, name }: { id: string; name: string }) {
  const { t } = useTranslation();
  const style = STATUS_STYLE.pending;
  return (
    <div data-testid={`prayer-row-${id}`} className={`${ROW} ${style.bg} ${style.border}`}>
      <NameAndGlyph id={id} name={name} tone={style.text} />
      <span className="inline-flex items-center gap-1 text-white/50 text-xs font-medium px-2 py-1 rounded-control border border-brand-border">
        <LockClosedIcon className="w-3.5 h-3.5" aria-hidden="true" />
        {t('salatTracker.notYet', 'not yet')}
      </span>
    </div>
  );
}
