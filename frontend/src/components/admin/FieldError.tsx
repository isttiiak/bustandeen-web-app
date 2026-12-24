/** Why a field was refused, under it. Point the field's aria-describedby at `id`. */
export function FieldError({ id, children }: { id: string; children: string | undefined }) {
  if (!children) return null;
  return (
    <p id={id} className="text-red-400 text-xs mt-1">
      {children}
    </p>
  );
}
