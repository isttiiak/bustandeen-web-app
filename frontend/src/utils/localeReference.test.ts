import { describe, expect, it } from 'vitest';
import { translateReference } from './localeReference.js';

describe('translateReference', () => {
  it('names both graders in Bangla when two grades are shown', () => {
    expect(translateReference('Tirmidhī 586 (ḥasan, al-Albānī; ḍaʿīf, Darussalam)', 'bn')).toBe(
      'তিরমিযী ৫৮৬ (হাসান, আলবানী; যঈফ, দারুসসালাম)'
    );
  });

  it('leaves English alone', () => {
    const s = 'Ḥasan (al-Albānī); Ḍaʿīf (Darussalam)';
    expect(translateReference(s, 'en')).toBe(s);
  });
});
