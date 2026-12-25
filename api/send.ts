/**
 * The same backend as index.ts, as a second function that may run for 300 s
 * (vercel.json): update emails go on after the answer (utils/background.ts).
 * Everything else keeps its 30 s, so a stuck request never hangs for minutes.
 */
export { default } from './index.js';
