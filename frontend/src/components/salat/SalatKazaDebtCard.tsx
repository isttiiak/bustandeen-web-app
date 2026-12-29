import { useTranslation } from 'react-i18next';
import { m as motion, AnimatePresence } from 'framer-motion';
import { PrayerId, useSetSalatDebtCounting } from '../../hooks/useSalatLog.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import Switch from '../Switch.js';
import { translateSalatName } from '@bustandeen/core';
import { ClockIcon } from '@heroicons/react/24/outline';
import { PrayerGlyph } from '../icons/IslamicIcons.js';
import { friendlyDate, MissedDayChips, DisclosureLabel } from './salatParts.js';

export interface SalatKazaDebtCardProps {
  calendarDataMap: Map<string, number>;
  excusedDates: { whole: ReadonlySet<string>; known: boolean };
  commitDebtEdit: (prayer: import('../../hooks/useSalatLog.js').PrayerId, rawValue: string) => void;
  debt: (import('../../hooks/useSalatLog.js').SalatDebt & { ok: boolean }) | undefined;
  debtDrafts: Partial<Record<import('../../hooks/useSalatLog.js').PrayerId, string>>;
  debtExpanded: boolean;
  isLoading: boolean;
  setCalendarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setDebtDrafts: React.Dispatch<
    React.SetStateAction<Partial<Record<import('../../hooks/useSalatLog.js').PrayerId, string>>>
  >;
  setDebtExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  setExpandedPrayer: React.Dispatch<
    React.SetStateAction<import('../../hooks/useSalatLog.js').PrayerId | null>
  >;
  setSelectedDate: React.Dispatch<React.SetStateAction<string>>;
  setShowSettings: React.Dispatch<React.SetStateAction<boolean>>;
  trackablePrayers: import('@bustandeen/core').PrayerInfo[];
}

export default function SalatKazaDebtCard({
  calendarDataMap,
  excusedDates,
  commitDebtEdit,
  debt,
  debtDrafts,
  debtExpanded,
  isLoading,
  setCalendarOpen,
  setDebtDrafts,
  setDebtExpanded,
  setExpandedPrayer,
  setSelectedDate,
  setShowSettings,
  trackablePrayers,
}: SalatKazaDebtCardProps) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const setCounting = useSetSalatDebtCounting();
  // WEB-04 "Count kaza debt": absent from an older server, so on.
  const counting = debt?.counting !== false;
  return (
    <>
      {!isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          layout
          className={`rounded-card border overflow-hidden shadow-elev-1 hover:shadow-hover transition-[border-color,box-shadow] ${
            (debt?.totalOwed ?? 0) > 0
              ? 'bg-brand-gold/[0.07] border-brand-gold/40'
              : 'bg-brand-deep border-brand-border'
          }`}
        >
          <button
            onClick={() => setDebtExpanded((v) => !v)}
            aria-expanded={debtExpanded}
            className="w-full p-3.5 flex items-center gap-3 text-left"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span
                className={`w-10 h-10 shrink-0 rounded-full border flex items-center justify-center ${
                  (debt?.totalOwed ?? 0) > 0
                    ? 'border-brand-gold/50 text-brand-gold'
                    : 'border-brand-border text-white/70'
                }`}
              >
                <ClockIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p
                  className={`font-bold text-sm leading-none ${(debt?.totalOwed ?? 0) > 0 ? 'text-brand-gold' : 'text-white/70'}`}
                >
                  {t('salatTracker.kazaDebtTitle', 'Kaza Debt')}
                </p>
                <p className="text-white/60 text-xs mt-0.5">
                  {(debt?.totalOwed ?? 0) > 0
                    ? t('salatTracker.kazaDebtOwed', '{{count}} prayers owed', {
                        count: debt?.totalOwed ?? 0,
                      })
                    : t('salatTracker.kazaDebtNone', 'Nothing owed, MashaAllah')}
                  {!counting && (
                    <span className="text-white/50">
                      {' · '}
                      {t('salatTracker.kazaCountingOffShort', 'not counted automatically')}
                    </span>
                  )}
                  {debt?.since && (
                    <span className="text-white/50">
                      {' · '}
                      {t('salatTracker.kazaDebtSince', 'since {{date}}', {
                        date: friendlyDate(debt.since, t),
                      })}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <span className="text-white/50 text-xs shrink-0">
              <DisclosureLabel open={debtExpanded} />
            </span>
          </button>

          <AnimatePresence>
            {debtExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden border-t border-brand-border/70"
              >
                <div className="px-3 py-3 space-y-2">
                  <label className="flex items-center gap-3 pb-2 border-b border-brand-border/50 cursor-pointer">
                    <span className="flex-1 min-w-0">
                      <span className="block text-white/80 text-xs font-semibold">
                        {t('salatTracker.kazaCountingLabel', 'Count kaza debt')}
                      </span>
                      <span className="block text-white/50 text-[11px] leading-relaxed mt-0.5">
                        {counting
                          ? t(
                              'salatTracker.kazaCountingOnHint',
                              'A prayer not logged by the end of its day is counted as owed. You can change it in one tap.'
                            )
                          : t(
                              'salatTracker.kazaCountingOffHint',
                              'Nothing is counted for you. A prayer you do not log stays open until you mark it.'
                            )}
                      </span>
                    </span>
                    <Switch
                      tone="gold"
                      checked={counting}
                      disabled={!user || setCounting.isPending}
                      onChange={(e) => setCounting.mutate(e.target.checked)}
                    />
                  </label>
                  <p className="text-white/60 text-[11px] leading-relaxed">
                    {counting
                      ? t(
                          'salatTracker.kazaDebtHint',
                          "Added automatically once a prayer's day passes without it being logged, so there is no need to tap Miss yourself. Owe some from before you started tracking, or need to correct a number? Just edit it directly below."
                        )
                      : t(
                          'salatTracker.kazaDebtHintOff',
                          'Only a Miss you mark yourself is added. Owe some from before you started tracking, or need to correct a number? Just edit it directly below.'
                        )}
                  </p>
                  {trackablePrayers.map((prayer) => {
                    const prayerId = prayer.id as PrayerId;
                    const owed = debt?.owed[prayerId] ?? 0;
                    const draft = debtDrafts[prayerId];
                    return (
                      <div
                        key={prayerId}
                        className="flex items-center gap-2 py-1.5 border-t border-brand-border/50 first:border-t-0"
                      >
                        <PrayerGlyph id={prayer.id} className="w-4 h-4 shrink-0 text-white/60" />
                        <label
                          htmlFor={`kaza-debt-${prayerId}`}
                          className="text-white/70 text-xs font-semibold flex-1 min-w-0 truncate"
                        >
                          {translateSalatName(prayer.id, prayer.name, t)}
                        </label>
                        <input
                          id={`kaza-debt-${prayerId}`}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={9999}
                          value={draft ?? String(owed)}
                          title={t('salatTracker.kazaDebtSetCount', 'Set exact count')}
                          onChange={(e) =>
                            setDebtDrafts((d) => ({ ...d, [prayerId]: e.target.value }))
                          }
                          onBlur={(e) => commitDebtEdit(prayerId, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                            if (e.key === 'Escape') {
                              // Put the saved count back first: the blur below
                              // commits what the field holds, and Escape means
                              // "keep what was there".
                              e.currentTarget.value = String(owed);
                              setDebtDrafts((d) => {
                                const next = { ...d };
                                delete next[prayerId];
                                return next;
                              });
                              e.currentTarget.blur();
                            }
                          }}
                          className={`w-14 px-2 py-1 rounded-lg bg-brand-deep border text-xs text-center font-bold tabular-nums ${
                            owed > 0
                              ? 'border-brand-gold/40 text-brand-gold'
                              : 'border-brand-border text-white/70'
                          }`}
                        />
                      </div>
                    );
                  })}
                  {/* Shortcut: clickable missed-day chips so the user can
                      jump straight to a past day and mark kaza, without
                      multiple nav clicks. Uses the 90-day calendar data
                      already fetched (completed < 5 = at least one gap). */}
                  <MissedDayChips
                    calendarDataMap={calendarDataMap}
                    excused={excusedDates}
                    since={debt?.since}
                    t={t}
                    setSelectedDate={setSelectedDate}
                    setExpandedPrayer={setExpandedPrayer}
                    setCalendarOpen={setCalendarOpen}
                  />

                  {(debt?.totalOwed ?? 0) > 0 && (
                    <div className="pt-2.5 mt-1 border-t border-brand-border/50">
                      <button
                        onClick={() => setShowSettings(true)}
                        className="text-brand-gold/80 hover:text-brand-gold text-[11px] underline underline-offset-2"
                      >
                        {t(
                          'salatTracker.kazaDebtResetPointer',
                          'Reset it in Prayer Tracker settings'
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </>
  );
}
