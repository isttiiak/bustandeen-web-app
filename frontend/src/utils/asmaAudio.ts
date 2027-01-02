// Pronunciation audio for Al-Asma al-Husna. Off for now: no source with clear
// permission has been found yet, so the play buttons are not shown and nothing
// is requested (issue 620). The file names are those of islamicapi.com
// (https://islamicapi.com/doc/asma-ul-husna/), mapped by Bustandeen's entry id
// rather than list index because Bustandeen's Tirmidhi ordering places As-Samad
// at #67 (IslamicAPI has Al-Ahad at #67), moves Malik-ul-Mulk & Dhul-Jalali
// wal-Ikram to #97-#98, and includes Al-Muhsin at #99 (no recording there).

/** Where the files are. Empty means no approved source yet, and turns every play button off. */
export const ASMA_AUDIO_BASE: string = '';

const ASMA_AUDIO_FILES: Record<string, string> = {
  'ar-rahman': 'rahman.mp3',
  'ar-raheem': 'rahim.mp3',
  'al-malik': 'malik.mp3',
  'al-quddus': 'quddus.mp3',
  'as-salam': 'salam.mp3',
  'al-mumin': 'mumin.mp3',
  'al-muhaymin': 'muhaimin.mp3',
  'al-aziz': 'aziz.mp3',
  'al-jabbar': 'jabbar.mp3',
  'al-mutakabbir': 'mutakabbir.mp3',
  'al-khaliq': 'khaliq.mp3',
  'al-bari': 'bari.mp3',
  'al-musawwir': 'musawwir.mp3',
  'al-ghaffar': 'ghaffar.mp3',
  'al-qahhar': 'qahhar.mp3',
  'al-wahhab': 'wahhab.mp3',
  'ar-razzaq': 'razzaq.mp3',
  'al-fattah': 'fattah.mp3',
  'al-alim': 'alim.mp3',
  'al-qabid': 'qabid.mp3',
  'al-basit': 'basit.mp3',
  'al-khafid': 'khafid.mp3',
  'ar-rafi': 'rafi.mp3',
  'al-muizz': 'muizz.mp3',
  'al-mudhill': 'mudhill.mp3',
  'as-sami': 'sami.mp3',
  'al-basir': 'basir.mp3',
  'al-hakam': 'hakam.mp3',
  'al-adl': 'adl.mp3',
  'al-latif': 'latif.mp3',
  'al-khabir': 'khabir.mp3',
  'al-halim': 'halim.mp3',
  'al-azim': 'azim.mp3',
  'al-ghafur': 'ghafur.mp3',
  'ash-shakur': 'shakur.mp3',
  'al-aliyy': 'ali.mp3',
  'al-kabir': 'kabir.mp3',
  'al-hafiz': 'hafiz.mp3',
  'al-muqit': 'muqit.mp3',
  'al-hasib': 'hasib.mp3',
  'al-jalil': 'jalil.mp3',
  'al-karim': 'karim.mp3',
  'ar-raqib': 'raqib.mp3',
  'al-mujib': 'mujib.mp3',
  'al-wasi': 'wasi.mp3',
  'al-hakim': 'hakim.mp3',
  'al-wadud': 'wadud.mp3',
  'al-majid': 'majeed.mp3', // #48 المجيد (Al-Majeed, The Glorious)
  'al-baith': 'baith.mp3',
  'ash-shahid': 'shahid.mp3',
  'al-haqq': 'haqq.mp3',
  'al-wakil': 'wakil.mp3',
  'al-qawiyy': 'qawi.mp3',
  'al-matin': 'matin.mp3',
  'al-waliyy': 'waliy.mp3', // #55 الولي (Al-Waliyy)
  'al-hamid': 'hamid.mp3',
  'al-muhsi': 'muhsi.mp3',
  'al-mubdi': 'mubdi.mp3',
  'al-muid': 'muid.mp3',
  'al-muhyi': 'muhyi.mp3',
  'al-mumit': 'mumit.mp3',
  'al-hayy': 'hayy.mp3',
  'al-qayyum': 'qayyum.mp3',
  'al-wajid': 'wajid.mp3',
  'al-majid-2': 'majid.mp3', // #65 الماجد (Al-Maajid, The Noble)
  'al-wahid': 'wahid.mp3',
  'as-samad': 'samad.mp3',
  'al-qadir': 'qadir.mp3',
  'al-muqtadir': 'muqtadir.mp3',
  'al-muqaddim': 'muqaddim.mp3',
  'al-muakhkhir': 'muakhkhir.mp3',
  'al-awwal': 'awwal.mp3',
  'al-akhir': 'akhir.mp3',
  'az-zahir': 'zahir.mp3',
  'al-batin': 'batin.mp3',
  'al-wali': 'wali.mp3', // #76 الوالي (Al-Waali)
  'al-mutaali': 'muta_ali.mp3',
  'al-barr': 'barr.mp3',
  'at-tawwab': 'tawwab.mp3',
  'al-muntaqim': 'muntaqim.mp3',
  'al-afuww': 'afuw.mp3',
  'ar-rauf': 'rauf.mp3',
  'al-muqsit': 'muqsit.mp3',
  'al-jami': 'jami.mp3',
  'al-ghaniyy': 'ghaniy.mp3',
  'al-mughni': 'mughni.mp3',
  'al-mani': 'mani.mp3',
  'ad-darr': 'darr.mp3',
  'an-nafi': 'nafi.mp3',
  'an-nur': 'nur.mp3',
  'al-hadi': 'hadi.mp3',
  'al-badi': 'badi.mp3',
  'al-baqi': 'baqi.mp3',
  'al-warith': 'warith.mp3',
  'ar-rashid': 'rashid.mp3',
  'as-sabur': 'sabur.mp3',
  'malik-ul-mulk': 'malik_ul_mulk.mp3',
  'dhul-jalali-wal-ikram': 'dhu_l_jalali_wal_ikram.mp3',
};

export function getAsmaAudioUrl(id: string, base = ASMA_AUDIO_BASE): string | null {
  const file = ASMA_AUDIO_FILES[id];
  return base && file ? `${base}/${file}` : null;
}

export function hasAsmaAudio(id: string): boolean {
  return getAsmaAudioUrl(id) !== null;
}
