import { describe, expect, it } from 'vitest';
import { changeReplyLang, hasOwnWords, insertIntoReply, startReply } from './replyTemplate.js';

// The ready-made start and end of a reply (v5.245.0).

const END = 'Warm regards,\nBustandeen\nNourish Your Deen';
const fresh = startReply('en', 'Amina');
const typed = (own: string, start = fresh) =>
  `${start.text.slice(0, start.cursor)}${own}${start.text.slice(start.cursor)}`;

describe('a new reply', () => {
  it('greets by name, and the cursor stands between the start and the end', () => {
    expect(typed('HERE')).toBe(
      `Assalamu Alaikum Amina,\n\nThank you for writing to us.\n\nHERE\n\n${END}`
    );
    expect(startReply('bn', '').text).toMatch(/^আসসালামু আলাইকুম,\n\n/);
  });

  it('cannot be sent until something was added to it', () => {
    expect(hasOwnWords(fresh.text, 'Amina')).toBe(false);
    expect(hasOwnWords(startReply('bn', 'Amina').text, 'Amina')).toBe(false);
    expect(hasOwnWords(`Assalamu Alaikum Amina,\n\n${END}`, 'Amina')).toBe(false);
    expect(hasOwnWords('  ', 'Amina')).toBe(false);
    expect(hasOwnWords(typed('Fixed.'), 'Amina')).toBe(true);
    expect(hasOwnWords('Only my words', 'Amina')).toBe(true);
  });

  it('changes language around what was written, and never what was changed by hand', () => {
    expect(changeReplyLang(fresh.text, 'Amina', 'bn')).toBe(startReply('bn', 'Amina').text);
    const bangla = changeReplyLang(typed('Fixed.'), 'Amina', 'bn');
    expect(bangla).toMatch(/^আসসালামু আলাইকুম Amina,[^]*\n\nFixed\.\n\nশুভেচ্ছান্তে,/);
    expect(changeReplyLang('Dear Amina, fixed.', 'Amina', 'bn')).toBe('Dear Amina, fixed.');
  });
});

describe('a saved reply', () => {
  const saved = 'Assalamu Alaikum Amina,\n\nIt is fixed.\n\nPlease reload.';

  it('greets once and ends once', () => {
    const whole = `${saved}\n\nWarm regards,\nBustandeen`;
    const once = `Assalamu Alaikum Amina,\n\nIt is fixed.\n\nPlease reload.\n\n${END}`;
    expect(insertIntoReply(fresh.text, whole, 'Amina', 'en')).toBe(once);
    expect(insertIntoReply(typed('First.'), whole, 'Amina', 'en')).toBe(
      typed('First.\n\nIt is fixed.\n\nPlease reload.')
    );
  });

  it('brings its own language to an empty reply', () => {
    const text = insertIntoReply(
      fresh.text,
      'আসসালামু আলাইকুম Amina,\n\nঠিক হয়েছে।\n\nশুভেচ্ছান্তে,\nBustandeen',
      'Amina',
      'bn'
    );
    expect(text).toBe(
      'আসসালামু আলাইকুম Amina,\n\nঠিক হয়েছে।\n\nশুভেচ্ছান্তে,\nBustandeen\nNourish Your Deen'
    );
  });

  it('is added whole below a reply that was written without them', () => {
    expect(insertIntoReply('My own', saved, 'Amina', 'en')).toBe(`My own\n\n${saved}`);
  });

  it('keeps a first line that says more than a greeting', () => {
    const text = insertIntoReply(fresh.text, 'Salam, it is fixed. Thank you.', 'Amina', 'en');
    expect(text).toContain('Salam, it is fixed. Thank you.');
  });
});
