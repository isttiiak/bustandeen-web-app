/** An address an admin can recognise but not read back: "r***@example.com". */
export const maskEmail = (email: string): string => {
  const at = email.lastIndexOf('@');
  return at < 1 ? '***' : `${email[0]}***${email.slice(at).toLowerCase()}`;
};
