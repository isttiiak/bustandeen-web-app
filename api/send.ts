/**
 * The same backend as index.ts, as a second function that may run for 300 s
 * (vercel.json): update emails go on after the answer (utils/background.ts), and the daily
 * sync of the Quran texts fetches some large ones (services/quranSync.service.ts), and the
 * daily deletion of closed accounts takes them one by one (services/accountDeletion.service.ts).
 * Everything else keeps its 30 s, so a stuck request never hangs for minutes.
 */
export { default } from './index.js';
