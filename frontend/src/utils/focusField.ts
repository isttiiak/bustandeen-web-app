/** Moves to a refused field, in the middle of the screen: focus alone can
 *  leave it under the panel's sticky header. */
export function focusField(field: HTMLElement | null): void {
  field?.scrollIntoView({ block: 'center' });
  field?.focus({ preventScroll: true });
}
