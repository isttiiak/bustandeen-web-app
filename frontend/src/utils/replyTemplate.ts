/** A saved reply with the person's name filled in. Without a name the gap and
 *  the space before it go: "Salam {{name}}," becomes "Salam,". */
export const fillTemplate = (text: string, name: string): string =>
  name.trim()
    ? text.replace(/\{\{\s*name\s*\}\}/gi, () => name.trim())
    : text.replace(/ ?\{\{\s*name\s*\}\}/gi, '');

/** Added below what is already written, so nothing typed is ever lost. */
export const addToDraft = (draft: string, text: string): string =>
  draft.trim() ? `${draft.trimEnd()}\n\n${text}` : text;
