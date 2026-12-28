import { useTranslation } from 'react-i18next';
import type { ClientErrorReport, ServerErrorReport } from '../../hooks/useAdminOps.js';
import { CARD } from '../bustanStyles.js';
import { CopyButton } from './CopyButton.js';

/** The total of each day. */
function DayCounts({ daily }: { daily: { day: string; count: number }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {daily.map((d) => (
        <span
          key={d.day}
          className="rounded-control border border-brand-border px-2 py-1 text-[11px] font-mono text-white/70"
        >
          {d.day}: <span className="text-brand-gold font-bold">{d.count}</span>
        </span>
      ))}
    </div>
  );
}

/** One line of a list of counted problems. */
function CountRow({
  title,
  place,
  count,
  days,
}: {
  title: string;
  place: string;
  count: number;
  days: number;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-brand-border/60 pb-2 last:border-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <p className="text-white/80 text-xs font-bold break-words">{title}</p>
        {place && <p className="text-white/70 text-[11px] font-mono break-words">{place}</p>}
      </div>
      {place && <CopyButton text={`${title}\n${place}`} what="error" />}
      <div className="text-right shrink-0">
        <p className="text-brand-gold text-sm font-bold">{count}</p>
        <p className="text-white/70 text-[10px]">
          {days} day{days === 1 ? '' : 's'}
        </p>
      </div>
    </div>
  );
}

/** Errors the app hit in visitors' browsers, last 7 UTC days (scrubbed). */
export function ClientErrorSection({ report }: { report: ClientErrorReport }) {
  const { t } = useTranslation();
  const total = report.daily.reduce((sum, d) => sum + d.count, 0);
  return (
    <section className="space-y-2">
      <h2 className="font-bold text-sm uppercase tracking-widest text-white/80">
        {t('adminOpsHealth.appErrorsTitle', 'App errors on devices (last 7 days, UTC)')}
      </h2>
      <div className={`${CARD} p-4 space-y-3`}>
        <p className="text-white/70 text-xs leading-relaxed">
          {t(
            'adminOpsHealth.appErrorsDesc',
            'Counted per day from {{since}} (kept 30 days): the message without addresses or long numbers, our file and line, the page type and the app version. No account, device or page address.',
            { since: report.sinceDay }
          )}
        </p>
        {total === 0 ? (
          <p className="text-white/70 text-sm">
            {t('adminOpsHealth.appErrorsNone', 'No app errors reported in this period.')}
          </p>
        ) : (
          <>
            <DayCounts daily={report.daily} />
            <div className="space-y-2">
              {report.top.map((r) => (
                <CountRow
                  key={`${r.kind}|${r.message}|${r.where}|${r.route}|${r.version}`}
                  title={r.message}
                  place={`${r.kind} · ${r.where} · ${r.route} · v${r.version}`}
                  count={r.count}
                  days={r.days}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** What our own server got wrong, last 7 UTC days (NL3, scrubbed). */
export function ServerErrorSection({ report }: { report: ServerErrorReport }) {
  return (
    <section className="space-y-2">
      <h2 className="font-bold text-sm uppercase tracking-widest text-white/80">
        Server errors (last 7 days, UTC)
      </h2>
      <div className={`${CARD} p-4 space-y-3`}>
        <p className="text-white/70 text-xs leading-relaxed">
          Counted per day from {report.sinceDay} (kept 30 days), without the person, the address or
          what they sent. Ten within ten minutes send you an email at once.
        </p>
        {report.top.length === 0 ? (
          <p className="text-white/70 text-sm">No server errors in this period.</p>
        ) : (
          <>
            <DayCounts daily={report.daily} />
            <div className="space-y-2">
              {report.top.map((r) => (
                <CountRow
                  key={`${r.method}|${r.route}|${r.status}|${r.message}|${r.where}|${r.version}`}
                  title={r.message}
                  place={`${r.status} · ${r.method} ${r.route} · ${r.where} · v${r.version}`}
                  count={r.count}
                  days={r.days}
                />
              ))}
            </div>
          </>
        )}
        <h3 className="border-t border-brand-border pt-3 text-xs font-bold text-white/80">
          Answers that took more than 3 seconds
        </h3>
        {report.slow.length === 0 ? (
          <p className="text-white/70 text-sm">None in this period.</p>
        ) : (
          <div className="space-y-2">
            {report.slow.map((r) => (
              <CountRow
                key={`${r.method}|${r.route}`}
                title={`${r.method} ${r.route}`}
                place=""
                count={r.count}
                days={r.days}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
