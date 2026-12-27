/** A full copy that we do not trust. The message is for our log: never put a text in it. */
export class BadCopyError extends Error {}

/** A row of a full copy, before it is checked */
export type Row = Record<string, unknown>;
