import type { ZikrEntry, ZikrEntryErrors } from '../../utils/zikrEntry.js';
import { ADMIN_INPUT_SM, ARABIC_FONT } from './adminParts.js';
import { FieldError } from './FieldError.js';

const FIELDS: {
  key: keyof ZikrEntry;
  label: string;
  optional?: boolean;
  half?: boolean;
  placeholder?: string;
}[] = [
  { key: 'name', label: 'Name' },
  { key: 'arabic', label: 'Arabic' },
  { key: 'transliteration', label: 'Transliteration', optional: true },
  { key: 'meaning', label: 'Meaning' },
  { key: 'source', label: 'Source', half: true, placeholder: 'Book and number' },
  { key: 'sourceUrl', label: 'Source link', half: true, placeholder: 'https://' },
  { key: 'grade', label: 'Grade', optional: true, half: true },
  { key: 'virtue', label: 'Virtue', optional: true, half: true },
];

/** The fields of one library entry, for approving a request and for editing.
 *  Each input's id is `${id}-${key}`, so a form can focus the first refused one. */
export function ZikrEntryFields({
  id,
  value,
  errors,
  onChange,
}: {
  id: string;
  value: ZikrEntry;
  errors: ZikrEntryErrors;
  onChange: (patch: Partial<ZikrEntry>) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {FIELDS.map(({ key, label, optional, half, placeholder }) => {
        const inputId = `${id}-${key}`;
        const props = {
          id: inputId,
          value: value[key],
          placeholder,
          'aria-required': !optional,
          'aria-invalid': !!errors[key],
          'aria-describedby': errors[key] ? `${inputId}-error` : undefined,
          className: `${ADMIN_INPUT_SM} w-full ${errors[key] ? '!border-red-400' : ''}`,
          onChange: (e: { target: { value: string } }) => onChange({ [key]: e.target.value }),
        };
        return (
          <div key={key} className={half ? '' : 'col-span-2'}>
            <label htmlFor={inputId} className="block text-white/70 text-xs mb-1">
              {label}
              {optional && ' (optional)'}
            </label>
            {key === 'meaning' ? (
              <textarea rows={2} {...props} />
            ) : (
              <input
                {...props}
                {...(key === 'arabic' && {
                  dir: 'rtl',
                  lang: 'ar',
                  className: `${props.className} ${ARABIC_FONT}`,
                })}
              />
            )}
            <FieldError id={`${inputId}-error`}>{errors[key]}</FieldError>
          </div>
        );
      })}
    </div>
  );
}
