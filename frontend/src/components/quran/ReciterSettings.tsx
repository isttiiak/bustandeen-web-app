import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getAyahReciterId,
  getReciterId,
  setAyahReciterId,
  setReciterId,
} from '../../utils/quranPrefs.js';

/** Every reciter has whole surahs (Listen) and single āyāt (the reader). */
const RECITER_OPTIONS = [
  { id: 'dossari', name: 'Yasser Al-Dossari (default)' },
  { id: 'alafasy', name: 'Mishary Alafasy' },
  { id: 'abdulbasit', name: 'Abdul Basit (Murattal)' },
  { id: 'husary', name: 'Mahmoud Al-Husary' },
  { id: 'sudais', name: 'Abdur-Rahman As-Sudais' },
  { id: 'maher', name: 'Maher Al-Muaiqly' },
  { id: 'minshawi', name: 'Muhammad Al-Minshawi' },
];

const SELECT =
  'select select-sm w-full mt-1.5 bg-shade/30 border-brand-border text-white rounded-control';

/**
 * Two reciters, both Yasser Al-Dossari by default: one for whole surahs in the
 * Listen tab (synced to the Quran profile through `onListenChange`), one for
 * the āyah-by-āyah recitation in the reader.
 */
export function ReciterSettings({ onListenChange }: { onListenChange: (id: string) => void }) {
  const { t } = useTranslation();
  const [listen, setListen] = useState(getReciterId);
  const [ayah, setAyah] = useState(getAyahReciterId);
  const options = RECITER_OPTIONS.map((r) => (
    <option key={r.id} value={r.id}>
      {r.name}
    </option>
  ));
  return (
    <div className="space-y-3">
      <div>
        <label className="text-white/80 text-xs font-bold" htmlFor="q-reciter">
          {t('quranSettings.reciterLabel', 'Reciter in Listen')}
        </label>
        <select
          id="q-reciter"
          className={SELECT}
          value={listen}
          onChange={(e) => {
            setListen(e.target.value);
            setReciterId(e.target.value);
            onListenChange(e.target.value);
          }}
        >
          {options}
        </select>
        <p className="text-white/70 text-[10px] mt-1">
          {t('quranSettings.reciterNote', 'Whole surahs in the Listen tab.')}
        </p>
      </div>
      <div>
        <label className="text-white/80 text-xs font-bold" htmlFor="q-ayah-reciter">
          {t('quranSettings.ayahReciterLabel', 'Reciter in the reader (āyah by āyah)')}
        </label>
        <select
          id="q-ayah-reciter"
          className={SELECT}
          value={ayah}
          onChange={(e) => {
            setAyah(e.target.value);
            setAyahReciterId(e.target.value);
          }}
        >
          {options}
        </select>
        <p className="text-white/70 text-[10px] mt-1">
          {t(
            'quranSettings.ayahReciterNote',
            'One āyah at a time, while you read. Audio from EveryAyah.com (Alafasy from Islamic Network).'
          )}
        </p>
      </div>
    </div>
  );
}
