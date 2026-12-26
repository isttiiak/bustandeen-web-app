import { htmlToParagraphs } from '../src/utils/htmlToParagraphs.js';

// Made-up lines only: Quran Foundation's texts may not be in this public repository.

const texts = (html) => htmlToParagraphs(html).paragraphs;

describe('htmlToParagraphs', () => {
  test('headings and paragraphs, with the place of each heading', () => {
    expect(
      htmlToParagraphs('<h1>Title</h1><h2 class="t"><span>Part</span> A</h2><p>One</p><p>Two</p>')
    ).toEqual({ paragraphs: ['Title', 'Part A', 'One', 'Two'], headings: [0, 1] });
  });

  test('text outside any tag, and paragraphs inside paragraphs, are kept', () => {
    expect(texts('Before<p><p>One</p><b>Two</b></p>After')).toEqual([
      'Before',
      'One',
      'Two',
      'After',
    ]);
    expect(texts('Only text')).toEqual(['Only text']);
  });

  test('a line break stays inside its paragraph, and is never an empty line', () => {
    expect(texts('<p>One<br />two<br><br/> three</p>')).toEqual(['One\ntwo\nthree']);
  });

  test('inline and unknown tags go, their words stay', () => {
    expect(
      texts(
        '<p>a <b>bold</b><em>er</em> <quran ref=/1/1-1>word</quran> <a href="x">link</a><!-- no --></p>'
      )
    ).toEqual(['a bolder word link']);
  });

  test('a "<" that is not a tag is text', () => {
    expect(texts('<p>1 < 2 and 3 > 2</p>')).toEqual(['1 < 2 and 3 > 2']);
  });

  test("a note's number gets brackets, other raised text does not", () => {
    expect(texts('<p>word<sup foot_note=5>1</sup> and ৩<sup>২</sup>, 1<sup>st</sup></p>')).toEqual([
      'word[1] and ৩[২], 1st',
    ]);
  });

  test('entities are decoded once, unknown ones stay', () => {
    expect(texts('<p>a&nbsp;&amp;&#39;&#x99;&quot; &amp;lt;b&amp;gt; &foo; &#0;</p>')).toEqual([
      'a &\'\u0099" &lt;b&gt; &foo; &#0;',
    ]);
  });

  test('invisible joiners inside words stay', () => {
    expect(texts('<p>ক্\u200cষ র\u200d্য</p>')).toEqual(['ক্\u200cষ র\u200d্য']);
  });

  test('nothing gives nothing', () => {
    expect(htmlToParagraphs('')).toEqual({ paragraphs: [], headings: [] });
    expect(htmlToParagraphs('<p> &nbsp; </p><h2></h2>')).toEqual({ paragraphs: [], headings: [] });
  });

  test('a very long text comes back whole and quickly', () => {
    const word = 'শব্দ ';
    const long = word.repeat(40_000).trim();
    const started = performance.now();
    expect(texts(`<p>${long}</p>`)).toEqual([long]);
    expect(texts('<'.repeat(100_000))).toEqual(['<'.repeat(100_000)]);
    expect(performance.now() - started).toBeLessThan(2000);
  });
});
