import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { GlobeAltIcon, LockClosedIcon, SignalIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, ITEM } from './bustanStyles.js';
import {
  coordinatesLabel,
  getPlaceLookup,
  reverseGeocodeCity,
  searchPlaces,
  setPlaceLookup,
  suggestPlaces,
  type PlaceLookup,
  type StoredLocation,
} from '../utils/geocode.js';
import { placeLabel } from '../utils/placeLabel.js';
import type { PlaceMatch, PlaceResult } from '../utils/placeSearch.js';

/**
 * GPS + city-search location picker for prayer-time calculations. Shared
 * between the first-run prompt on the Prayer Times page and the "Change
 * location" section of Prayer Time settings: one copy of the GPS/search
 * flow instead of two.
 */
export default function LocationPicker({
  onLocationChange,
}: {
  onLocationChange: (loc: StoredLocation) => void;
}) {
  const { t, i18n } = useTranslation();
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [citySearching, setCitySearching] = useState(false);
  const [cityError, setCityError] = useState('');
  const [citySuggestions, setCitySuggestions] = useState<PlaceMatch[]>([]);
  // The suggestion the arrow keys stand on; -1 = none, Enter then searches.
  const [active, setActive] = useState(-1);
  const listId = useId();
  // Only the answer to the latest text may fill the list.
  const latest = useRef(0);
  useEffect(
    () => () => {
      latest.current = -1;
    },
    []
  );

  const showSuggestions = (list: PlaceMatch[]) => {
    setCitySuggestions(list);
    setActive(-1);
  };
  const [lookup, setLookup] = useState<PlaceLookup>(getPlaceLookup);

  const chooseLookup = (mode: PlaceLookup) => {
    setLookup(mode);
    setPlaceLookup(mode);
    latest.current++;
    showSuggestions([]);
    setCityError('');
  };

  const requestLocation = useCallback(() => {
    setLocLoading(true);
    setLocError('');
    if (!('geolocation' in navigator)) {
      setLocError(
        t(
          'prayerTimes.geoNotSupported',
          'Location is not available in this browser. Search for your city instead.'
        )
      );
      setLocLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const city = await reverseGeocodeCity(latitude, longitude);
        const name = city ?? coordinatesLabel(latitude, longitude);
        onLocationChange({ latitude, longitude, name });
        setLocLoading(false);
      },
      () => {
        // GPS denied: nudge city search
        setLocError(t('prayerTimes.gpsDenied', 'Location was not allowed. Type your city below.'));
        setLocLoading(false);
      },
      { timeout: 10000 }
    );
  }, [onLocationChange, t]);

  const pickPlace = (p: PlaceResult) => {
    latest.current++;
    showSuggestions([]);
    // Only these three are saved, always with the English name.
    onLocationChange({ latitude: p.latitude, longitude: p.longitude, name: p.name });
  };

  /** Suggestions while typing, from the list on the device in both modes. */
  const onType = (value: string) => {
    setCityInput(value);
    setCityError('');
    const turn = ++latest.current;
    void suggestPlaces(value)
      .then((list) => {
        if (latest.current === turn) showSuggestions(list);
      })
      .catch(() => {
        /* the list could not load: the Search button says so */
      });
  };

  const searchByCity = async () => {
    if (!cityInput.trim()) return;
    const turn = ++latest.current;
    setCitySearching(true);
    setCityError('');
    showSuggestions([]);
    try {
      const results = await searchPlaces(cityInput);
      if (latest.current === turn) {
        const exact = results.filter((r) => r.match === 'exact');
        const sure = exact.length === 1 ? exact[0] : results.length === 1 ? results[0] : undefined;
        if (!results.length) {
          setCityError(
            lookup === 'device'
              ? t(
                  'prayerTimes.cityNotFoundDevice',
                  'Not in the on-device city list. Try a nearby larger city, or switch place names to OpenStreetMap below.'
                )
              : t('prayerTimes.cityNotFound', 'City not found. Try a different name.')
          );
        }
        // A similar spelling is only offered: the person says if it is right.
        else if (sure && sure.match !== 'close') pickPlace(sure);
        else showSuggestions(results);
      }
    } catch {
      if (latest.current === turn)
        setCityError(
          t('prayerTimes.searchFailed', 'Search failed. Check your internet connection.')
        );
    }
    if (latest.current !== -1) setCitySearching(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Enter that only finishes a word on a Bangla keyboard is not a choice.
    if (e.nativeEvent.isComposing) return;
    const count = citySuggestions.length;
    if (e.key === 'Enter') {
      const chosen = citySuggestions[active];
      if (chosen) pickPlace(chosen);
      else void searchByCity();
    } else if (count && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      // From the field to the first or last one, round and back to the field.
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => ((i + 1 + step + count + 1) % (count + 1)) - 1);
    } else if (count && e.key === 'Escape') {
      // Closes the list, not the drawer it stands in.
      e.preventDefault();
      e.stopPropagation();
      latest.current++;
      showSuggestions([]);
    }
  };

  const onlyClose = citySuggestions.length > 0 && citySuggestions.every((s) => s.match === 'close');

  return (
    <div className="space-y-3">
      {/* Option 1: GPS */}
      <button
        onClick={requestLocation}
        disabled={locLoading}
        className={`${ITEM} w-full flex items-center gap-3 shadow-elev-1`}
      >
        <span className="w-9 h-9 rounded-control bg-brand-emerald/15 flex items-center justify-center shrink-0">
          {locLoading ? (
            <span className="loading loading-spinner loading-xs text-brand-emerald" />
          ) : (
            <SignalIcon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-brand-emerald font-bold text-sm">
            {t('prayerTimes.useGps', 'Use GPS (recommended)')}
          </span>
          <span className="block text-white/70 text-xs">
            {t('prayerTimes.gpsDesc', 'Most accurate. Requires browser location permission.')}
          </span>
        </span>
      </button>
      {locError && <p className="text-red-400 text-xs">{locError}</p>}

      {/* Divider */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-brand-border" />
        <span className="text-white/70 text-xs">{t('prayerTimes.or', 'or')}</span>
        <div className="flex-1 h-px bg-brand-border" />
      </div>

      {/* Option 2: City search */}
      <div>
        <p className="text-white/70 text-xs mb-2">
          {t(
            'prayerTimes.citySearchDesc',
            'Search by city. No GPS needed, and the times are just as accurate.'
          )}
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded={citySuggestions.length > 0}
            aria-controls={citySuggestions.length > 0 ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={t('prayerTimes.cityPlaceholder', 'e.g. Dhaka, London, Karachi...')}
            aria-label={t('prayerTimes.citySearchDesc', 'Search by city')}
            className="input h-11 text-sm flex-1 min-w-0 bg-shade/30 border border-brand-border rounded-control text-white placeholder-white/50 focus:border-brand-emerald/50 focus:outline-none"
          />
          <button
            onClick={() => void searchByCity()}
            disabled={citySearching || !cityInput.trim()}
            className={`${BTN_PRIMARY} h-11 !py-0 shrink-0`}
          >
            {citySearching ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              t('prayerTimes.search', 'Search')
            )}
          </button>
        </div>
        {cityError && <p className="text-red-400 text-xs mt-1">{cityError}</p>}
        {citySuggestions.length > 0 && (
          <div className="mt-2 space-y-1.5">
            <p id={`${listId}-label`} className="text-white/70 text-[11px]">
              {onlyClose
                ? t('prayerTimes.pickCloseCity', 'Did you mean:')
                : t('prayerTimes.pickCity', 'Pick your city:')}
            </p>
            <div
              id={listId}
              role="listbox"
              aria-labelledby={`${listId}-label`}
              className="space-y-1.5"
            >
              {citySuggestions.map((s, i) => (
                <button
                  key={`${s.latitude},${s.longitude}`}
                  id={`${listId}-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  tabIndex={-1}
                  onClick={() => pickPlace(s)}
                  className={`${ITEM} w-full min-h-[44px] !py-2 text-white/80 hover:text-white text-sm ${
                    i === active ? '!border-brand-emerald !bg-brand-emerald/20' : ''
                  }`}
                >
                  {placeLabel(s.name, i18n.language)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Where place NAMES come from (prayer times are on-device either way) */}
      <div className="rounded-card border border-brand-border bg-brand-surface/50 shadow-elev-1 p-3 space-y-2">
        <p className="text-white/80 text-xs font-bold">
          {t('prayerTimes.placeLookupTitle', 'Finding place names')}
        </p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {(['device', 'osm'] as const).map((mode) => {
            const active = lookup === mode;
            const Icon = mode === 'device' ? LockClosedIcon : GlobeAltIcon;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => chooseLookup(mode)}
                className={`text-left px-3 py-2 rounded-control border text-xs transition-colors ${
                  active
                    ? 'border-brand-emerald bg-brand-emerald/20 text-white ring-1 ring-inset ring-brand-emerald'
                    : 'border-brand-border bg-brand-deep text-white/70 hover:border-brand-emerald/40'
                }`}
              >
                <span className="font-bold flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {mode === 'device'
                    ? t('prayerTimes.placeLookupDevice', 'On this device')
                    : t('prayerTimes.placeLookupOsm', 'OpenStreetMap')}
                </span>
                <span className="block text-[11px] mt-0.5">
                  {mode === 'device'
                    ? t('prayerTimes.placeLookupDeviceHint', 'Private, ~1,480 cities')
                    : t('prayerTimes.placeLookupOsmHint', 'Any town or village')}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-white/70 text-[11px] leading-relaxed">
          {lookup === 'device'
            ? t(
                'prayerTimes.placeLookupDeviceNote',
                'Your location never leaves this device. Place names come from a city list inside the app.'
              )
            : t(
                'prayerTimes.placeLookupOsmNote',
                "To name your place, its location rounded to about 1 km (or the city you type) is sent to OpenStreetMap's free Nominatim service. Prayer times are still calculated on this device and nothing is sent to Bustandeen."
              )}
        </p>
      </div>
    </div>
  );
}
