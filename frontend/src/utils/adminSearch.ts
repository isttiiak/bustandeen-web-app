/** What was typed to find a person, as a request header: an address is kept in
 *  server logs (backend utils/adminSearch.ts reads it). */
export const searchHeader = (text: string): Record<string, string> =>
  text ? { 'X-Admin-Search': encodeURIComponent(text) } : {};
