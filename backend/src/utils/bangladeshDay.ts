const SIX_HOURS = 6 * 3_600_000;

/** The civil date in Bangladesh (UTC+6 all year), YYYY-MM-DD. The team works
 *  there, so their mail and reminders follow its days. */
export const bangladeshDay = (now = new Date()): string =>
  new Date(now.getTime() + SIX_HOURS).toISOString().slice(0, 10);
