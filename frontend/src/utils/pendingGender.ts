/** The gender a sign-up link brought along (sent by the phone app's form), from
 * "Create my account" until the first `/api/auth/verify` a moment later on the same
 * page. In memory only: if the page is left before that, the setup simply asks. */
type Gender = 'male' | 'female';
let pending: Gender | undefined;

export const setPendingGender = (gender: Gender | undefined): void => {
  pending = gender;
};
export const getPendingGender = (): Gender | undefined => pending;
