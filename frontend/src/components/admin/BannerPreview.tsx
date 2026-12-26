import { useState } from 'react';
import type { BannerForm } from '../../utils/bannerForm.js';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import { AnnouncementBar, AnnouncementDetails } from '../AnnouncementParts.js';
import { OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { OPTION_CHIP } from './adminParts.js';

const WIDTHS = [
  ['phone', 'Phone'],
  ['desktop', 'Desktop'],
] as const;

/** The site's own banner with the text being written. Its details open too. */
export function BannerPreview({ form }: { form: BannerForm }) {
  const [bangla, setBangla] = useState(false);
  const hasBangla = !!form.titleBn.trim() && !!form.bodyBn.trim();
  const inBangla = bangla && hasBangla;
  const shown = {
    title: (inBangla ? form.titleBn : form.title).trim() || 'e.g. Ramadan hours changed',
    body: (inBangla ? form.bodyBn : form.body).trim(),
    link: form.link.trim(),
    preview: true,
  };
  const [width, setWidth] = useState<'phone' | 'desktop'>('phone');
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEscapeKey(close, open);
  return (
    <section aria-label="Preview" className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-white/70 text-xs font-bold">As visitors see it</p>
        {WIDTHS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setWidth(id)}
            aria-pressed={width === id}
            className={`${OPTION_CHIP} ${width === id ? OPTION_ON : OPTION_OFF}`}
          >
            {label}
          </button>
        ))}
        {hasBangla && (
          <button
            type="button"
            onClick={() => setBangla((v) => !v)}
            aria-pressed={inBangla}
            className={`${OPTION_CHIP} ${inBangla ? OPTION_ON : OPTION_OFF}`}
          >
            In Bangla
          </button>
        )}
      </div>
      <div
        className={`border border-brand-border overflow-hidden ${width === 'phone' ? 'max-w-[375px]' : ''}`}
      >
        <AnnouncementBar {...shown} onDetails={() => setOpen(true)} onDismiss={close} />
      </div>
      {open && <AnnouncementDetails {...shown} onCancel={close} onCloseForever={close} />}
    </section>
  );
}
