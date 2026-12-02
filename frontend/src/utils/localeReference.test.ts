import { describe, expect, it } from 'vitest';
import { translateReference } from './localeReference.js';

describe('translateReference', () => {
  it('names both graders in Bangla when two grades are shown', () => {
    expect(translateReference('Tirmidhī 586 (ḥasan, al-Albānī; ḍaʿīf, Darussalam)', 'bn')).toBe(
      'তিরমিযী ৫৮৬ (হাসান, আলবানী; যঈফ, দারুসসালাম)'
    );
  });

  it('reads both spellings of Jāmiʿ at-Tirmidhī', () => {
    expect(translateReference('Ṣaḥīḥ Muslim 728; Jāmiʿ at-Tirmidhī 415', 'bn')).toBe(
      'সহীহ মুসলিম ৭২৮; জামিʼ আত-তিরমিযী ৪১৫'
    );
    expect(translateReference('Jāmiʿ al-Tirmidhī 430', 'bn')).toBe('জামিʼ আত-তিরমিযী ৪৩০');
  });

  it('leaves English alone', () => {
    const s = 'Ḥasan (al-Albānī); Ḍaʿīf (Darussalam)';
    expect(translateReference(s, 'en')).toBe(s);
  });
});
