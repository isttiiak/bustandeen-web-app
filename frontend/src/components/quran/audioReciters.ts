// Full-surah audio only exists for some editions on each CDN — every entry
// here was verified (HTTP 200) against its host. islamic.network takes the
// plain surah number; mp3quran.net wants it zero-padded to 3 digits.
export const RECITERS: Array<{ id: string; name: string; url: (n: number) => string }> = [
  // Priority pair (Istiak's spec): Yasser Al-Dossari default, Alafasy second.
  {
    id: 'dossari',
    name: 'Yasser Al-Dossari',
    url: (n) => `https://server11.mp3quran.net/yasser/${String(n).padStart(3, '0')}.mp3`,
  },
  {
    id: 'alafasy',
    name: 'Mishary Alafasy',
    url: (n) => `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${n}.mp3`,
  },
  {
    id: 'abdulbasit',
    name: 'Abdul Basit (Murattal)',
    url: (n) => `https://cdn.islamic.network/quran/audio-surah/128/ar.abdulbasitmurattal/${n}.mp3`,
  },
  {
    id: 'husary',
    name: 'Mahmoud Al-Husary',
    url: (n) => `https://server13.mp3quran.net/husr/${String(n).padStart(3, '0')}.mp3`,
  },
  {
    id: 'sudais',
    name: 'Abdur-Rahman As-Sudais',
    url: (n) => `https://server11.mp3quran.net/sds/${String(n).padStart(3, '0')}.mp3`,
  },
  {
    id: 'maher',
    name: 'Maher Al-Muaiqly',
    url: (n) => `https://server12.mp3quran.net/maher/${String(n).padStart(3, '0')}.mp3`,
  },
  {
    id: 'minshawi',
    name: 'Muhammad Al-Minshawi',
    url: (n) => `https://server10.mp3quran.net/minsh/${String(n).padStart(3, '0')}.mp3`,
  },
];
