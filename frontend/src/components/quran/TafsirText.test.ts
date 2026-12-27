import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { TafsirResult } from '../../hooks/useQuran.js';
import { TafsirText } from './TafsirText.js';

// Made-up lines: the real texts may not be in this repository.
const tafsir = (more: Partial<TafsirResult>): TafsirResult => ({
  text: '',
  resourceName: 'An edition',
  editionId: 1,
  language: 'en',
  url: 'https://quran.com',
  ...more,
});
const html = (data: TafsirResult | undefined) =>
  renderToStaticMarkup(createElement(TafsirText, { tafsir: data, style: {} }));

describe('TafsirText', () => {
  it('shows every paragraph, and only the headings as headings', () => {
    const out = html(tafsir({ text: 'A heading\n\nOne.\nTwo.\n\nThree.', headings: [0] }));
    expect(out).toContain('<h3 class="font-bold">A heading</h3><p>One.\nTwo.</p><p>Three.</p>');
  });

  it('sets a paragraph from the right only when all of it is Arabic', () => {
    const out = html(tafsir({ text: '«نص تجريبي»\n\nنص in English\n\nنص বাংলা লেখা' }));
    expect(out).toContain('<p dir="rtl" lang="ar">«نص تجريبي»</p>');
    expect(out).toContain('<p>نص in English</p><p>نص বাংলা লেখা</p>');
  });

  it('says in the language of the app that there is no text', () => {
    const out = html(tafsir({ text: 'No tafsir text is available.', available: false }));
    expect(out).toContain('quranReader.tafsirNone');
    expect(out).not.toContain('No tafsir text');
  });

  it('shows nothing without an answer', () => {
    expect(html(undefined)).toBe('');
  });
});
