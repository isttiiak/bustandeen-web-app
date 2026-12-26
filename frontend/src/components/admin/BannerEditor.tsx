import { useState, type RefObject } from 'react';
import { countryName } from '@bustandeen/core';
import { focusField } from '../../utils/focusField.js';
import { bannerErrors, type BannerErrors, type BannerForm } from '../../utils/bannerForm.js';
import { BTN_PRIMARY, CARD } from '../bustanStyles.js';
import { COUNTRY_CODES } from '../profile/profileParts.js';
import { ADMIN_INPUT_SM, BTN_SMALL } from './adminParts.js';
import { BannerPreview } from './BannerPreview.js';
import { Choice, FILTER_LABEL } from './Choice.js';
import { FieldError } from './FieldError.js';

/** As the server has them (announcement.schemas.ts). */
const TITLE_MAX = 200;
const BODY_MAX = 2000;
const COUNTRIES = [
  ['', 'Everyone'],
  ...Object.values(COUNTRY_CODES)
    .map((code): [string, string] => [code, countryName(code, 'en')])
    .sort((a, b) => a[1].localeCompare(b[1])),
] as [string, string][];
const fieldId = (key: string) => `banner-${key}`;

/** Writes a banner, or corrects one (N8). */
export function BannerEditor({
  form,
  onChange,
  mode,
  note,
  titleRef,
  pending,
  onSave,
  onCancel,
}: {
  form: BannerForm;
  onChange: (change: Partial<BannerForm>) => void;
  /** 'live': corrects one that is shown. 'waiting': one that starts later. */
  mode: 'new' | 'live' | 'waiting';
  note?: string | undefined;
  titleRef: RefObject<HTMLInputElement | null>;
  pending: boolean;
  onSave: () => void;
  onCancel: () => void;
}) {
  const [errors, setErrors] = useState<BannerErrors>({});

  const save = () => {
    const found = bannerErrors(form, mode === 'live');
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) focusField(document.getElementById(fieldId(first)));
    else onSave();
  };

  const field = (
    key: Exclude<keyof BannerForm, 'country'>,
    label: string,
    {
      max,
      rows,
      ...input
    }: { max?: number; rows?: number; type?: string; lang?: string; placeholder?: string } = {}
  ) => {
    const error = errors[key];
    const id = fieldId(key);
    const shared = {
      id,
      value: form[key],
      onChange: (e: { target: { value: string } }) => {
        onChange({ [key]: e.target.value });
        setErrors(({ [key]: _, ...others }) => others);
      },
      maxLength: max,
      'aria-invalid': !!error,
      'aria-describedby':
        [error && `${id}-error`, max && `${id}-count`].filter(Boolean).join(' ') || undefined,
      className: `${ADMIN_INPUT_SM} w-full ${error ? '!border-red-400' : ''}`,
      ...input,
    };
    return (
      <div className={FILTER_LABEL}>
        <label htmlFor={id}>{label}</label>
        {rows ? (
          <textarea rows={rows} {...shared} />
        ) : (
          <input
            {...shared}
            ref={key === 'title' ? (titleRef as RefObject<HTMLInputElement>) : null}
          />
        )}
        {max && (
          <p id={`${id}-count`} className="text-right">
            {form[key].length} of {max}
          </p>
        )}
        <FieldError id={`${id}-error`}>{error}</FieldError>
      </div>
    );
  };

  return (
    <div className={`${CARD} p-4 space-y-3`}>
      {note && <p className="text-white/80 text-xs">{note}</p>}
      {field('title', 'Banner title', {
        max: TITLE_MAX,
        placeholder: 'e.g. Ramadan hours changed',
      })}
      {field('body', 'Banner details', { max: BODY_MAX, rows: 3 })}
      {field('titleBn', 'Title in Bangla (optional)', { max: TITLE_MAX, lang: 'bn' })}
      {field('bodyBn', 'Details in Bangla (optional)', { max: BODY_MAX, rows: 3, lang: 'bn' })}
      {field('link', 'Link (optional)', { max: 500, placeholder: '/calendar or https://…' })}
      <div className="grid sm:grid-cols-3 gap-3">
        {mode === 'new' && (
          <Choice
            label="Who sees it"
            value={form.country}
            options={COUNTRIES}
            onChange={(country) => onChange({ country })}
          />
        )}
        {mode !== 'live' &&
          field('starts', 'Starts (your time, empty: now)', { type: 'datetime-local' })}
        {field('ends', 'Ends (your time, optional)', { type: 'datetime-local' })}
      </div>

      {(form.title.trim() || form.body.trim()) && <BannerPreview form={form} />}

      <button
        onClick={save}
        disabled={!form.title.trim() || !form.body.trim() || pending}
        className={BTN_PRIMARY}
      >
        {pending
          ? 'Saving…'
          : mode !== 'new'
            ? 'Save the correction'
            : form.starts
              ? 'Schedule'
              : 'Publish'}
      </button>
      {mode !== 'new' && (
        <button onClick={onCancel} className={`${BTN_SMALL} ml-2`}>
          Cancel
        </button>
      )}
    </div>
  );
}
