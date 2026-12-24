import { useState } from 'react';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import { AnnouncementBar, AnnouncementDetails } from '../AnnouncementParts.js';
import { OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { OPTION_CHIP } from './adminParts.js';

const WIDTHS = [
  ['phone', 'Phone'],
  ['desktop', 'Desktop'],
] as const;

/** The site's own banner with the text being written. Its details open too. */
export function BannerPreview({ title, body }: { title: string; body: string }) {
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
      </div>
      <div
        className={`border border-brand-border overflow-hidden ${width === 'phone' ? 'max-w-[375px]' : ''}`}
      >
        <AnnouncementBar
          title={title}
          body={body}
          onDetails={() => setOpen(true)}
          onDismiss={close}
        />
      </div>
      {open && (
        <AnnouncementDetails title={title} body={body} onCancel={close} onCloseForever={close} />
      )}
    </section>
  );
}
