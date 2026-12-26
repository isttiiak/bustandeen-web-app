import { AcademicCapIcon } from '@heroicons/react/24/outline';
import { BTN_SMALL } from '../components/admin/adminParts.js';
import { PRACTICE, practiceLink } from './practiceMode.js';

/** On top of every page in practice mode, always in sight. The links load the
 *  page anew: that is what starts over and what leaves. */
export default function PracticeBanner() {
  if (!PRACTICE) return null;
  return (
    <aside aria-label="Practice mode" className="border-b border-brand-gold/40 bg-brand-deep">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-brand-gold/15 px-4 py-2 sm:px-6">
        <p className="flex items-center gap-2 text-sm text-white">
          <AcademicCapIcon className="h-5 w-5 shrink-0 text-brand-gold" aria-hidden="true" />
          <span>
            <b className="text-brand-gold">Practice.</b> The people and numbers are made up. Nothing
            is saved or sent.
          </span>
        </p>
        <span className="flex gap-2 sm:ml-auto">
          <a href={practiceLink(PRACTICE)} className={`${BTN_SMALL} min-h-[44px]`}>
            Start over
          </a>
          <a href="/admin" className={`${BTN_SMALL} min-h-[44px]`}>
            Leave practice
          </a>
        </span>
      </div>
    </aside>
  );
}
