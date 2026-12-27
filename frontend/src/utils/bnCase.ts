// Bangla case endings for place names. A name in Bangla script takes the
// real ending (ঢাকার, সিলেটের, বাংলাদেশে); a name in Latin script keeps the
// hyphenated form the pages always used (Dhaka-এর).
/** Does the name end in Bangla script? */
export const BN_SCRIPT = /[ঀ-৿]$/;
// A final chandrabindu (নওগাঁ) does not change the ending.
const bnBase = (name: string) => name.replace(/ঁ$/, '');
const BN_VOWEL_SIGN = /[া-ৌ]$/; // া ি ী ু ূ ৃ ে ৈ ো ৌ
const BN_I_U_SIGN = /[ি-ৄ]$/; // ি ী ু ূ ৃ
const BN_VOWEL_LETTER = /[অ-ঔ]$/; // অ ... ঔ
/** Genitive: ঢাকার, সিলেটের, ঠাকুরগাঁওয়ের, Dhaka-এর. */
export function bnOf(name: string): string {
  if (!BN_SCRIPT.test(name)) return `${name}-এর`;
  const base = bnBase(name);
  if (BN_VOWEL_SIGN.test(base)) return `${name}র`;
  if (BN_VOWEL_LETTER.test(base)) return `${name}য়ের`;
  return `${name}ের`;
}
/** Locative: ঢাকায়, রাজশাহীতে, বাংলাদেশে, Dhaka-এ. */
export function bnIn(name: string): string {
  if (!BN_SCRIPT.test(name)) return `${name}-এ`;
  const base = bnBase(name);
  if (BN_I_U_SIGN.test(base)) return `${name}তে`;
  if (BN_VOWEL_SIGN.test(base)) return `${name}য়`;
  if (BN_VOWEL_LETTER.test(base)) return `${name}য়ে`;
  return `${name}ে`;
}
