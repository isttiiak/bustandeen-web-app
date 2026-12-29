import { useEffect, useMemo, useState, type ComponentType, type SVGProps } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronUpIcon,
  LockClosedIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';
import LocationPicker from '../components/LocationPicker.js';
import OnboardingAboutStep from '../components/onboarding/OnboardingAboutStep.js';
import OnboardingPrayerStep from '../components/onboarding/OnboardingPrayerStep.js';
import {
  CrescentIcon,
  LeafIcon,
  MosqueIcon,
  TasbihIcon,
} from '../components/icons/IslamicIcons.js';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  OPTION_OFF,
  OPTION_ON,
} from '../components/bustanStyles.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useGoal, useUpdateGoal } from '../hooks/useAnalytics.js';
import { useQuranSummary, useUpdateQuranProfile } from '../hooks/useQuran.js';
import { useSaveGender, useUpdateProfile, useUserProfile } from '../hooks/useUserProfile.js';
import {
  countryName,
  loadZoneLookup,
  dismissPrayerDefaultsSuggestion,
  getAsrMadhab,
  getCalcMethod,
  regionCountry,
  regionPrayerDefaults,
  setAsrMadhab,
  setCalcMethod,
  type AsrMadhab,
  type CalculationMethodId,
} from '@bustandeen/core';
import type { StoredLocation } from '../utils/geocode.js';
import { formatLocaleNumber } from '../utils/localeDate.js';
import { placeLabel } from '../utils/placeLabel.js';
import { asrBySchool } from '@bustandeen/core';
import {
  DEFAULT_QURAN_AYAT,
  DEFAULT_ZIKR_GOAL,
  QURAN_AYAT_OPTIONS,
  ZIKR_GOAL_OPTIONS,
  HABITS,
  getFocusHabits,
  getHomeTimeline,
  initialGoal,
  markGenderSkipped,
  markOnboardedLocally,
  moveHabit,
  setFocusHabits,
  type Habit,
} from '../utils/onboarding.js';
import { getHomeGoals, isSectionOn, saveSetupHomeChoice } from '../utils/homeSections.js';
import Switch from '../components/Switch.js';

const LOCATION_KEY = 'bustandeen_location';
type StepId = 'about' | 'location' | 'prayer' | 'habits';

function readLocation(): StoredLocation | null {
  try {
    const raw = localStorage.getItem(LOCATION_KEY);
    return raw ? (JSON.parse(raw) as StoredLocation) : null;
  } catch {
    return null;
  }
}

const HABIT_ICON: Record<Habit, ComponentType<SVGProps<SVGSVGElement>>> = {
  salat: MosqueIcon,
  zikr: TasbihIcon,
  quran: BookOpenIcon,
  fasting: CrescentIcon,
};

/**
 * First-run setup (audit T3.3): brother or sister (only when the account has no
 * answer yet; the sign-up form does not ask), where you pray, how your times are worked
 * out, and what you want to grow first. Every step can be skipped, and every
 * choice is the same setting as in Prayer time settings / Zikr / Quran, so it
 * can be changed there later. Reminders are not asked (D6: native apps first).
 */
export default function Onboarding() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const user = useAuthStore((s) => s.user);
  const { data: dbProfile } = useUserProfile();
  // Asked only without an answer; it stays in the row once answered here, so Back works.
  const [genderPick, setGenderPick] = useState<'male' | 'female' | null>(null);
  const askGender = genderPick !== null || !(user?.gender || dbProfile?.gender);
  const steps: StepId[] = [
    ...(askGender ? (['about'] as const) : []),
    'location',
    'prayer',
    'habits',
  ];
  const [stepId, setStepId] = useState<StepId | null>(null);
  const step = Math.max(0, stepId ? steps.indexOf(stepId) : 0);
  const current = steps[step]!;
  const [saving, setSaving] = useState(false);

  // Location (on this device only)
  const [location, setLocation] = useState<StoredLocation | null>(readLocation);
  const [changingLocation, setChangingLocation] = useState(false);
  const saveLocation = (loc: StoredLocation) => {
    setLocation(loc);
    setChangingLocation(false);
    try {
      localStorage.setItem(LOCATION_KEY, JSON.stringify(loc));
    } catch {
      /* private mode: times work for this visit only */
    }
  };

  // The place's country is known once the zone map is here: render again then.
  const [, setZoneMapReady] = useState(false);
  useEffect(() => {
    if (location) void loadZoneLookup().then(() => setZoneMapReady(true));
  }, [location]);

  // Calculation method + ʿAṣr school, preselected to the saved
  // choice or this country's usual one (regionPrayerDefaults).
  const country = regionCountry();
  const region = regionPrayerDefaults();
  const usualLabel = country
    ? t('salatSettings.usualIn', 'Usual in {{country}}', { country: countryName(country, lang) })
    : null;
  // Until the person picks one, both follow the place just set, not the
  // phone's country: Next saves what is shown.
  const [methodPick, setMethod] = useState<CalculationMethodId | null>(null);
  const [madhabPick, setMadhab] = useState<AsrMadhab | null>(null);
  const method = methodPick ?? getCalcMethod();
  const madhab = madhabPick ?? getAsrMadhab();
  const asrTimes = useMemo(() => {
    if (!location) return null;
    // The picked method, not the saved one: nothing is saved until Next.
    return asrBySchool(location.latitude, location.longitude, new Date(), method);
  }, [location, method]);

  // The order of the four habits + starting goals + what Home shows
  const { data: zikrGoal } = useGoal();
  const { data: quranSummary } = useQuranSummary();
  const [habits, setHabits] = useState<Habit[]>(getFocusHabits);
  // U5: a switch per habit for its Home section (Salat = the timeline) and
  // one for Today's goals. With no section on, the goals card stays on.
  const [homeOn, setHomeOn] = useState<Record<Habit, boolean>>(() => ({
    salat: getHomeTimeline(),
    zikr: isSectionOn('zikr'),
    quran: isSectionOn('quran'),
    fasting: isSectionOn('fasting'),
  }));
  const [goalsPick, setGoalsPick] = useState(() => getHomeGoals().on);
  const noSection = !HABITS.some((h) => homeOn[h]);
  const goalsOn = goalsPick || noSection;
  const [zikrTarget, setZikrTarget] = useState<number | null>(null);
  const [quranAyat, setQuranAyat] = useState<number | null>(null);
  const zikrPick =
    zikrTarget ?? initialGoal(zikrGoal?.dailyTarget, ZIKR_GOAL_OPTIONS, DEFAULT_ZIKR_GOAL);
  const quranPick =
    quranAyat ??
    initialGoal(quranSummary?.profile.dailyGoalAyat, QURAN_AYAT_OPTIONS, DEFAULT_QURAN_AYAT);

  const updateProfile = useUpdateProfile();
  const saveGender = useSaveGender();
  const updateGoal = useUpdateGoal();
  const updateQuran = useUpdateQuranProfile();

  const finishOnboarding = () => {
    markOnboardedLocally(user?.uid);
    // Left unanswered is an answer too: the slim bar does not ask again.
    if (askGender && !genderPick) markGenderSkipped(user?.uid);
    // Fire and forget: the local flag already hides the flow on this device.
    updateProfile.mutate({ onboarded: true });
  };

  /** Also on Skip setup: a tapped answer counts without Next. */
  const saveAnswer = () => {
    if (current === 'about' && genderPick && genderPick !== user?.gender) {
      // Not waited for: the setup goes on, and Profile has the same choice.
      saveGender(genderPick).catch(() =>
        toast.error(
          t(
            'onboarding.aboutSaveFailed',
            'This could not be saved. You can set it in your profile.'
          )
        )
      );
    }
  };

  const skip = () => {
    saveAnswer();
    finishOnboarding();
    navigate('/', { replace: true });
  };

  const savePrayerChoice = () => {
    setCalcMethod(method);
    setAsrMadhab(madhab);
    // An explicit choice answers the one-time "your country usually…" card.
    dismissPrayerDefaultsSuggestion();
  };

  const finish = async () => {
    setSaving(true);
    setFocusHabits(habits);
    saveSetupHomeChoice(homeOn, goalsOn);
    const writes: Promise<unknown>[] = [];
    if (zikrPick !== zikrGoal?.dailyTarget) {
      writes.push(updateGoal.mutateAsync({ dailyTarget: zikrPick }));
    }
    if (quranPick !== quranSummary?.profile.dailyGoalAyat) {
      writes.push(updateQuran.mutateAsync({ dailyGoalAyat: quranPick }));
    }
    const results = await Promise.allSettled(writes);
    finishOnboarding();
    setSaving(false);
    if (results.some((r) => r.status === 'rejected')) {
      toast.error(
        t(
          'onboarding.goalSaveFailed',
          'Your goals could not be saved. You can set them on the Zikr and Quran pages.'
        )
      );
    } else {
      toast.success(t('onboarding.done', 'All set. May Allah put barakah in it.'));
    }
    navigate('/', { replace: true });
  };

  const next = () => {
    saveAnswer();
    if (current === 'prayer') savePrayerChoice();
    setStepId(steps[step + 1] ?? current);
    window.scrollTo({ top: 0 });
  };

  const stepTitle = {
    about: t('onboarding.aboutTitle', 'Are you a brother or a sister?'),
    location: t('onboarding.locationTitle', 'Where do you pray?'),
    prayer: t('onboarding.prayerTitle', 'Your prayer times'),
    habits: t('onboarding.orderTitle', 'Your habits, in your order'),
  }[current];

  return (
    <div className="min-h-screen bg-brand-void">
      <div className="max-w-lg mx-auto px-4 py-6 sm:py-10">
        {/* Top row: back, progress, skip */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 mb-5">
          {step > 0 ? (
            <button
              onClick={() => setStepId(steps[step - 1]!)}
              className="justify-self-start flex items-center gap-1 text-white/70 hover:text-white text-sm min-h-[44px] pr-2"
            >
              <ChevronLeftIcon className="w-4 h-4" aria-hidden="true" />
              {t('onboarding.back', 'Back')}
            </button>
          ) : (
            <span />
          )}
          <div
            className="flex items-center gap-1.5"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={step + 1}
            aria-label={t('onboarding.progress', 'Step {{n}} of {{total}}', {
              n: formatLocaleNumber(step + 1),
              total: formatLocaleNumber(steps.length),
            })}
          >
            {steps.map((id, i) => (
              <span
                key={id}
                className={`h-1.5 rounded-full transition-all ${
                  i === step
                    ? 'w-6 bg-brand-emerald'
                    : i < step
                      ? 'w-3 bg-brand-emerald/60'
                      : 'w-3 bg-brand-border'
                }`}
              />
            ))}
          </div>
          <button
            onClick={skip}
            className="justify-self-end text-white/70 hover:text-white text-sm underline underline-offset-2 min-h-[44px] pl-2"
          >
            {t('onboarding.skip', 'Skip setup')}
          </button>
        </div>

        {/* The screen's one arch */}
        <header className="rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-6 pt-10 pb-6 text-center mb-5">
          <LeafIcon className="w-8 h-8 mx-auto text-brand-emerald" aria-hidden="true" />
          {step === 0 && (
            <p className="text-brand-gold text-xs font-semibold uppercase tracking-wider mt-3">
              {t('onboarding.welcome', 'Welcome to Bustandeen')}
            </p>
          )}
          <h1 className="font-display text-white text-2xl font-bold mt-2">{stepTitle}</h1>
          <p className="text-white/70 text-sm mt-2 leading-relaxed">
            {
              {
                about: t(
                  'onboarding.aboutIntro',
                  'So the app can greet you and show what fits you. You can also leave it for later.'
                ),
                location: t(
                  'onboarding.locationIntro',
                  'Prayer times are worked out on this device from your location. It never leaves your phone.'
                ),
                prayer: t(
                  'onboarding.prayerIntro',
                  'We picked what most mosques near you use. Match your local mosque if it differs.'
                ),
                habits: t(
                  'onboarding.orderIntro',
                  'Home follows this order. Move a habit up or down; small and steady is the aim.'
                ),
              }[current]
            }
          </p>
          <p className="text-white/50 text-xs mt-3">
            {t('onboarding.progress', 'Step {{n}} of {{total}}', {
              n: formatLocaleNumber(step + 1),
              total: formatLocaleNumber(steps.length),
            })}
          </p>
        </header>

        {current === 'about' && <OnboardingAboutStep value={genderPick} onPick={setGenderPick} />}

        {current === 'location' && (
          <section className={`${CARD} p-5`}>
            {location && !changingLocation ? (
              <div className="flex items-center justify-between gap-2 p-3 rounded-control border border-brand-border bg-brand-surface/50">
                <span className="flex items-center gap-1.5 text-white/80 text-sm min-w-0">
                  <MapPinIcon className="w-4 h-4 text-brand-emerald shrink-0" aria-hidden="true" />
                  <span className="truncate" data-testid="onboarding-location">
                    {placeLabel(location.name, i18n.language)}
                  </span>
                </span>
                <button
                  onClick={() => setChangingLocation(true)}
                  className={`${BTN_SECONDARY} !px-3 !py-1.5 !text-xs shrink-0`}
                >
                  {t('prayerTimes.change', 'Change')}
                </button>
              </div>
            ) : (
              <LocationPicker onLocationChange={saveLocation} />
            )}
            {!location && (
              <p className="flex items-start gap-2 text-white/60 text-xs mt-4 leading-relaxed">
                <LockClosedIcon className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
                {t(
                  'onboarding.locationLater',
                  'No location yet? That is fine. Prayer times wait until you set one.'
                )}
              </p>
            )}
          </section>
        )}

        {current === 'prayer' && (
          <OnboardingPrayerStep
            madhab={madhab}
            setMadhab={setMadhab}
            method={method}
            setMethod={setMethod}
            asrTimes={asrTimes}
            usualLabel={usualLabel}
            regionAsr={region.asr}
            regionMethod={region.method}
          />
        )}

        {current === 'habits' && (
          <section className="space-y-2.5" aria-label={stepTitle}>
            <ol className="space-y-2.5">
              {habits.map((h, idx) => {
                const Icon = HABIT_ICON[h];
                const label = t(`onboarding.habit.${h}`);
                return (
                  <li
                    key={h}
                    data-habit={h}
                    className={`rounded-card border shadow-elev-1 bg-brand-deep ${
                      idx === 0 ? 'border-brand-emerald/50' : 'border-brand-border'
                    }`}
                  >
                    <div className="flex items-center gap-3 p-3 pl-4">
                      <span
                        className="w-6 text-center font-display font-bold text-brand-gold tabular-nums shrink-0"
                        aria-hidden="true"
                      >
                        {formatLocaleNumber(idx + 1)}
                      </span>
                      <span className="w-10 h-10 rounded-control bg-brand-emerald/15 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-white font-bold text-sm">{label}</span>
                        <span className="block text-white/70 text-xs mt-0.5 leading-snug">
                          {t(`onboarding.habitDetail.${h}`)}
                        </span>
                      </span>
                      <span className="flex flex-col shrink-0">
                        <button
                          type="button"
                          onClick={() => setHabits((cur) => moveHabit(cur, h, -1))}
                          disabled={idx === 0}
                          aria-label={t('onboarding.moveUp', 'Move {{habit}} up', { habit: label })}
                          className="w-11 h-9 min-h-0 flex items-center justify-center rounded-control text-white/70 hover:text-white hover:bg-white/5 disabled:opacity-30"
                        >
                          <ChevronUpIcon className="w-5 h-5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setHabits((cur) => moveHabit(cur, h, 1))}
                          disabled={idx === habits.length - 1}
                          aria-label={t('onboarding.moveDown', 'Move {{habit}} down', {
                            habit: label,
                          })}
                          className="w-11 h-9 min-h-0 flex items-center justify-center rounded-control text-white/70 hover:text-white hover:bg-white/5 disabled:opacity-30"
                        >
                          <ChevronDownIcon className="w-5 h-5" aria-hidden="true" />
                        </button>
                      </span>
                    </div>

                    {h === 'zikr' && (
                      <GoalChips
                        label={t('onboarding.zikrGoal', 'Daily zikr goal')}
                        options={ZIKR_GOAL_OPTIONS}
                        value={zikrPick}
                        onChange={setZikrTarget}
                        format={(n) => formatLocaleNumber(n)}
                      />
                    )}
                    {h === 'quran' && (
                      <GoalChips
                        label={t('onboarding.quranGoal', 'Daily Quran goal')}
                        options={QURAN_AYAT_OPTIONS}
                        value={quranPick}
                        onChange={setQuranAyat}
                        format={(n) =>
                          t('onboarding.ayatCount', '{{n}} āyāt', { n: formatLocaleNumber(n) })
                        }
                      />
                    )}
                    <label className="flex items-center gap-3 px-4 py-1 border-t border-brand-border/60 cursor-pointer">
                      <span className="flex-1 min-w-0 text-xs leading-snug">
                        <span className="block text-white/85 font-semibold">
                          {homeOn[h]
                            ? t('onboarding.onHome', 'On Home')
                            : t('onboarding.notOnHome', 'Not on Home')}
                        </span>
                        <span className="block text-white/60">{t(`onboarding.${h}OnHome`)}</span>
                      </span>
                      <span className="w-11 h-11 shrink-0 flex items-center justify-center">
                        <Switch
                          size="sm"
                          checked={homeOn[h]}
                          onChange={(e) => setHomeOn((cur) => ({ ...cur, [h]: e.target.checked }))}
                          aria-label={t('onboarding.showOnHome', 'Show {{habit}} on Home', {
                            habit: label,
                          })}
                        />
                      </span>
                    </label>
                  </li>
                );
              })}
            </ol>

            <p className="text-white/70 text-xs leading-relaxed px-1 pt-1">
              {t(
                'onboarding.homeIntro',
                'Start small: Zikr and the goals card are on. Turn more on now or any time in Settings.'
              )}
            </p>
            <label className="flex items-center gap-3 p-4 rounded-card border border-brand-border bg-brand-deep shadow-elev-1 cursor-pointer">
              <span className="flex-1 min-w-0">
                <span className="block text-white font-bold text-sm">
                  {t('onboarding.goalsTitle', "Today's goals card")}
                </span>
                <span className="block text-white/70 text-xs mt-0.5 leading-snug">
                  {noSection
                    ? t(
                        'onboarding.goalsKept',
                        'With no habit on Home, the goals card stays so Home is never empty.'
                      )
                    : t('onboarding.goalsDetail', 'Your progress towards each daily goal.')}
                </span>
              </span>
              <Switch
                checked={goalsOn}
                disabled={noSection}
                onChange={(e) => setGoalsPick(e.target.checked)}
                aria-label={t('onboarding.goalsTitle', "Today's goals card")}
              />
            </label>
          </section>
        )}

        <div className="mt-6">
          {step < steps.length - 1 ? (
            <button onClick={next} className={`${BTN_PRIMARY} w-full min-h-[48px]`}>
              {current === 'location' && !location
                ? t('onboarding.nextNoLocation', 'Continue without location')
                : current === 'about' && !genderPick
                  ? t('onboarding.nextNoAnswer', 'Continue without answering')
                  : t('onboarding.next', 'Next')}
            </button>
          ) : (
            <button
              onClick={() => void finish()}
              disabled={saving}
              className={`${BTN_PRIMARY} w-full min-h-[48px]`}
            >
              {t('onboarding.finish', 'Start')}
            </button>
          )}
          <p className="text-white/50 text-xs text-center mt-3 leading-relaxed">
            {t('onboarding.changeLater', 'You can change any of this later in Settings.')}
          </p>
        </div>
      </div>
    </div>
  );
}

function GoalChips({
  label,
  options,
  value,
  onChange,
  format,
}: {
  label: string;
  options: readonly number[];
  value: number;
  onChange: (n: number) => void;
  format: (n: number) => string;
}) {
  return (
    <div className="px-4 pb-4 -mt-1" role="radiogroup" aria-label={label}>
      <p className="text-white/70 text-xs font-semibold mb-2">{label}</p>
      <div className="flex gap-2">
        {options.map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={`flex-1 min-h-[44px] rounded-control border text-sm font-bold tabular-nums transition-colors ${
              value === n ? OPTION_ON : OPTION_OFF
            }`}
          >
            {format(n)}
          </button>
        ))}
      </div>
    </div>
  );
}
