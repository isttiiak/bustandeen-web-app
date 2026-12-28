import i18n from '../i18n.js';

/** The language an email from our server is written in: the app's own. */
export const emailLang = (): 'en' | 'bn' => (i18n.language?.startsWith('bn') ? 'bn' : 'en');
