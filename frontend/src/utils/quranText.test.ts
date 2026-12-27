import { TRANSLATION_FIXES, mendTranslation } from './translationFixes.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import xml from '../../data/tanzil/quran-uthmani.xml?raw';
import buildScript from '../../scripts/build-quran-text.mjs?raw';
import backendCounts from '../../../backend/src/utils/surahAyahCounts.ts?raw';

// Audit T2.6: the bundled Tanzil text must be a verbatim copy (Tanzil's terms
// forbid any change) and every file must carry Tanzil's notice. These checks
// parse the XML on their own, independently of scripts/build-quran-text.mjs.
// Files are read through Vite (?raw, import.meta.glob) so the test needs no
// Node types.

const files = import.meta.glob<string>('../../public/quran/uthmani/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const rawSurah = (n: number) => files[`../../public/quran/uthmani/${n}.json`] ?? '';

const store = new Map<string, unknown>();
vi.mock('./idbCache.js', () => ({
  idbGet: (key: string) => Promise.resolve(store.get(key)),
  idbSet: (key: string, value: unknown) => {
    store.set(key, value);
    return Promise.resolve();
  },
  idbKeys: (prefix: string) =>
    Promise.resolve([...store.keys()].filter((key) => key.startsWith(prefix))),
  idbRemove: (key: string) => {
    store.delete(key);
    return Promise.resolve();
  },
}));

const { arabicAyahs, loadSurahText } = await import('./quranData.js');
import type { TanzilSurah } from './quranData.js';

const xmlSurahs = [...xml.matchAll(/<sura index="(\d+)"[^>]*>([\s\S]*?)<\/sura>/g)].map((m) => ({
  surah: Number(m[1]),
  ayahs: [...(m[2] ?? '').matchAll(/<aya index="\d+" text="([^"]*)"(?: bismillah="([^"]*)")?/g)],
}));
const surahFile = (n: number) => JSON.parse(rawSurah(n)) as TanzilSurah;

// Standard Kufan counts, read from the backend's table so the two can't drift.
const BACKEND_COUNTS = (/SURAH_AYAH_COUNTS[^=]*=\s*\[([\s\S]*?)\]/.exec(backendCounts)?.[1] ?? '')
  .split(',')
  .filter((s) => s.trim() !== '')
  .map(Number)
  .slice(1);

describe('bundled Tanzil text', () => {
  it('is the pinned Tanzil Uthmani v1.1 file', async () => {
    // The file is UTF-8 without a BOM, so its bytes are the string's encoding.
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(xml));
    const sha = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const pinned = /TANZIL_SHA256 = '([0-9a-f]{64})'/.exec(buildScript)?.[1];
    expect(sha).toBe(pinned);
    expect(xml).toContain('Tanzil Quran Text (Uthmani, Version 1.1)');
    expect(xml).not.toContain('&'); // no XML entities to unescape
  });

  it('has 114 files, 6,236 ayat, and the standard count for every surah', () => {
    expect(Object.keys(files)).toHaveLength(114);
    expect(BACKEND_COUNTS).toHaveLength(114);
    let start = 1;
    for (let n = 1; n <= 114; n++) {
      const s = surahFile(n);
      expect(s.surah).toBe(n);
      expect(s.ayahs).toHaveLength(BACKEND_COUNTS[n - 1] ?? -1);
      expect(s.start).toBe(start);
      start += s.ayahs.length;
    }
    expect(start - 1).toBe(6236);
  });

  it('copies every ayah and basmala byte for byte', () => {
    expect(xmlSurahs).toHaveLength(114);
    for (const { surah, ayahs } of xmlSurahs) {
      const s = surahFile(surah);
      expect(s.ayahs).toEqual(ayahs.map((a) => a[1]));
      expect(s.bismillah).toBe(ayahs[0]?.[2]);
    }
  });

  it("carries Tanzil's full notice and a link in every file", () => {
    const notice = /<!--([\s\S]*?)-->/.exec(xml)?.[1]?.trim();
    expect(notice).toContain('CHANGING IT IS NOT ALLOWED');
    for (let n = 1; n <= 114; n++) {
      const s = surahFile(n);
      expect(s.notice).toBe(notice);
      expect(s.source).toContain('https://tanzil.net');
    }
  });

  // Expected Arabic is always taken from the files, never typed here: typed
  // Arabic can order the same marks differently (e.g. shadda + fatha).
  it('has a basmala on every surah but al-Fātiḥah (its ayah 1) and at-Tawbah', () => {
    const basmala = surahFile(1).ayahs[0];
    expect(basmala?.split(' ')).toHaveLength(4);
    expect(surahFile(1).bismillah).toBeUndefined();
    expect(surahFile(9).bismillah).toBeUndefined();
    // Tanzil writes the first letter with a shadda (بِّسْمِ) before at-Tīn (95)
    // and al-Qadr (97); alquran.cloud showed the same. Compare the other words.
    const rest = (t?: string) => t?.split(' ').slice(1);
    for (let n = 2; n <= 114; n++) {
      if (n === 9) continue;
      const b = surahFile(n).bismillah;
      if (n === 95 || n === 97) expect(rest(b)).toEqual(rest(basmala));
      else expect(b).toBe(basmala);
    }
  });
});

describe('arabicAyahs', () => {
  it('puts the basmala before ayah 1 only, as the reader always showed it', () => {
    const file = surahFile(112);
    const ikhlas = arabicAyahs(file);
    expect(ikhlas[0]).toBe(`${file.bismillah} ${file.ayahs[0]}`);
    expect(ikhlas.slice(1)).toEqual(file.ayahs.slice(1));
    expect(arabicAyahs(surahFile(1))).toEqual(surahFile(1).ayahs);
    expect(arabicAyahs(surahFile(9))).toEqual(surahFile(9).ayahs);
  });
});

describe('loadSurahText', () => {
  let apiUp = true;
  let serverAnswer: () => Response | Promise<Response>;
  const serverCalls: string[] = [];
  /** Our server's answer for a surah with `count` āyāt; made-up lines */
  const lines = (count: number) => () =>
    Response.json({ ok: true, ayat: Array.from({ length: count }, (_, i) => `line ${i + 1}`) });
  const apiCalls: string[] = [];
  /** Where the device keeps a translation from Quran Foundation */
  const key = (surah: number, id = 'qf.213') => `bustandeen_quran_qf_${id}_${surah}`;

  beforeEach(() => {
    store.clear();
    apiCalls.length = 0;
    apiUp = true;
    serverCalls.length = 0;
    serverAnswer = lines(4);
    vi.stubGlobal('fetch', (input: string) => {
      const local = /^\/quran\/uthmani\/(\d+)\.json$/.exec(input);
      if (local) {
        return Promise.resolve(new Response(rawSurah(Number(local[1]))));
      }
      if (input.includes('/api/quran/')) {
        serverCalls.push(input);
        return Promise.resolve().then(serverAnswer);
      }
      apiCalls.push(input);
      if (!apiUp) return Promise.reject(new TypeError('Failed to fetch'));
      const eds = input.split('/editions/')[1]?.split(',') ?? [];
      const count = surahFile(Number(/surah\/(\d+)\//.exec(input)?.[1])).ayahs.length;
      const data = eds.map((ed) => ({
        ayahs: Array.from({ length: count }, (_, i) => ({ text: `${ed} ${i + 1}` })),
      }));
      return Promise.resolve(new Response(JSON.stringify({ data })));
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('takes the Arabic from the bundle, translations from the API, transliteration from our server', async () => {
    const ayat = await loadSurahText(112, ['en.sahih', 'bn.bengali'], true);
    expect(apiCalls).toEqual([
      'https://api.alquran.cloud/v1/surah/112/editions/en.sahih,bn.bengali',
    ]);
    expect(serverCalls).toHaveLength(1);
    expect(serverCalls[0]).toMatch(/\/api\/quran\/transliteration\?surah=112$/);
    expect(ayat).toHaveLength(4);
    expect(ayat[1]).toEqual({
      numberInSurah: 2,
      number: 6223,
      arabic: surahFile(112).ayahs[1],
      translations: ['en.sahih 2', 'bn.bengali 2'],
      transliteration: 'line 2',
    });
  });

  it('keeps the transliteration in memory only, and asks for a surah once', async () => {
    serverAnswer = lines(3);
    await loadSurahText(103, ['en.sahih'], true);
    const again = await loadSurahText(103, ['en.sahih'], true);
    expect(again[2]?.transliteration).toBe('line 3');
    expect(serverCalls).toHaveLength(1);
    expect(JSON.stringify([...store])).not.toContain('line 3');
  });

  it('shows no transliteration unless it is whole, and asks again next time', async () => {
    const wrong: Array<() => Response | Promise<Response>> = [
      lines(2), // al-Kawthar has 3 āyāt
      () => Response.json({ ok: true, ayat: ['line 1', ' ', 'line 3'] }),
      () => Response.json({ ok: false, code: 'transliteration_unavailable' }, { status: 503 }),
      () => new Response('<!doctype html>'),
      () => Promise.reject(new TypeError('Failed to fetch')),
    ];
    for (const answer of wrong) {
      serverAnswer = answer;
      const ayat = await loadSurahText(108, ['en.sahih'], true);
      expect(ayat.map((a) => a.transliteration)).toEqual(['', '', '']);
      expect(ayat[1]?.translations).toEqual(['en.sahih 2']);
      expect(ayat[1]?.arabic).toBe(surahFile(108).ayahs[1]);
    }
    serverAnswer = lines(3);
    expect((await loadSurahText(108, ['en.sahih'], true))[0]?.transliteration).toBe('line 1');
    expect(serverCalls).toHaveLength(wrong.length + 1);
  });

  describe('a translation from Quran Foundation', () => {
    const DAY = 24 * 60 * 60 * 1000;
    const saved = (days: number, count = 3) => ({
      at: Date.now() - days * DAY,
      ayat: Array.from({ length: count }, (_, i) => `saved ${i + 1}`),
    });
    const first = async (eds = ['qf.213']) => (await loadSurahText(108, eds))[0]?.translations;

    beforeEach(() => {
      serverAnswer = lines(3);
    });

    it('comes from our server, beside one from the API, in the chosen order', async () => {
      expect(await first(['qf.213', 'en.sahih'])).toEqual(['line 1', 'en.sahih 1']);
      expect(await first(['bn.bengali', 'qf.213'])).toEqual(['bn.bengali 1', 'line 1']);
      expect(serverCalls).toHaveLength(1);
      expect(serverCalls[0]).toMatch(/\/api\/quran\/translation\?id=213&surah=108$/);
      expect(apiCalls.join()).not.toContain('qf.');
    });

    it('two of them ask alquran.cloud nothing', async () => {
      expect(await first(['qf.161', 'qf.162'])).toEqual(['line 1', 'line 1']);
      expect(apiCalls).toEqual([]);
    });

    it('is kept on the device and renewed after a day', async () => {
      store.set(key(108), saved(0.9));
      expect(await first()).toEqual(['saved 1']);
      expect(serverCalls).toHaveLength(0);
      store.set(key(108), saved(1.1));
      expect(await first()).toEqual(['line 1']);
      expect(store.get(key(108))).toMatchObject({ ayat: ['line 1', 'line 2', 'line 3'] });
    });

    it('opens from the device when there is no answer, or a broken one', async () => {
      store.set(key(108), saved(20));
      const wrong: Array<() => Response | Promise<Response>> = [
        () => Promise.reject(new TypeError('Failed to fetch')),
        () => new Response('<!doctype html>', { status: 502 }),
        () => Response.json({ ok: false }, { status: 500 }),
        lines(2),
      ];
      for (const answer of wrong) {
        serverAnswer = answer;
        expect(await first()).toEqual(['saved 1']);
      }
    });

    it('leaves the device when our server has it no more', async () => {
      store.set(key(108), saved(2));
      serverAnswer = () =>
        Response.json({ ok: false, code: 'translation_unavailable' }, { status: 503 });
      const ayat = await loadSurahText(108, ['qf.213']);
      expect(ayat.map((a) => a.translations)).toEqual([[''], [''], ['']]);
      expect(ayat[0]?.arabic).toBeTruthy();
      expect(store.has(key(108))).toBe(false);
    });

    it('once a visit, copies not renewed for 7 days are deleted', async () => {
      vi.resetModules();
      const fresh = await import('./quranData.js');
      store.set(key(1), saved(8, 7));
      store.set(key(103), saved(6));
      store.set('bustandeen_surah_extras_1_en.sahih_v1', 'another');
      await fresh.loadSurahText(108, ['qf.213']);
      await vi.waitFor(() => expect(store.has(key(1))).toBe(false));
      expect(store.has(key(103))).toBe(true);
      expect(store.has('bustandeen_surah_extras_1_en.sahih_v1')).toBe(true);
    });
  });

  describe('when an answer is slow', () => {
    /** Both sites answer after `ms`; the Arabic is in the app itself. */
    const slow = (ms: number) => {
      const quick = fetch;
      vi.stubGlobal('fetch', (input: string, init?: RequestInit) =>
        input.startsWith('/quran/uthmani/')
          ? quick(input)
          : new Promise((resolve, reject) => {
              setTimeout(() => resolve(quick(input)), ms);
              init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
            })
      );
    };
    beforeEach(() => {
      serverAnswer = lines(3);
      vi.useFakeTimers();
    });
    afterEach(() => vi.useRealTimers());

    it('the Arabic comes first, and the lines when they arrive', async () => {
      slow(8000);
      const onLate = vi.fn();
      const loading = loadSurahText(110, ['qf.161', 'en.sahih'], true, onLate);
      await vi.advanceTimersByTimeAsync(1500);
      const now = await loading;
      expect(now.map((a) => a.arabic)).toEqual(arabicAyahs(surahFile(110)));
      expect(now[0]).toMatchObject({ translations: ['', ''], transliteration: '' });
      expect(onLate).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(7000);
      expect(onLate).toHaveBeenCalledTimes(1);
      expect(onLate.mock.calls[0]?.[0]).toMatchObject([
        { ...now[0], translations: ['line 1', 'en.sahih 1'], transliteration: 'line 1' },
        { translations: ['line 2', 'en.sahih 2'], transliteration: 'line 2' },
        { translations: ['line 3', 'en.sahih 3'], transliteration: 'line 3' },
      ]);
    });

    it('a quick answer is not given twice', async () => {
      slow(300);
      const onLate = vi.fn();
      const loading = loadSurahText(110, ['qf.162'], false, onLate);
      await vi.advanceTimersByTimeAsync(300);
      expect((await loading)[0]?.translations).toEqual(['line 1']);
      await vi.advanceTimersByTimeAsync(30_000);
      expect(onLate).not.toHaveBeenCalled();
    });

    it('a copy on the device is shown meanwhile, and renewed for the next visit', async () => {
      slow(8000);
      store.set(key(110, 'qf.163'), {
        at: Date.now() - 2 * 24 * 60 * 60 * 1000,
        ayat: ['old 1', 'old 2', 'old 3'],
      });
      const loading = loadSurahText(110, ['qf.163']);
      await vi.advanceTimersByTimeAsync(1500);
      expect((await loading)[0]?.translations).toEqual(['old 1']);
      await vi.advanceTimersByTimeAsync(7000);
      expect(store.get(key(110, 'qf.163'))).toMatchObject({ ayat: ['line 1', 'line 2', 'line 3'] });
    });

    it('our server is given up after 20 seconds', async () => {
      slow(60_000);
      const loading = loadSurahText(110, ['qf.213']);
      await vi.advanceTimersByTimeAsync(20_000);
      const ayat = await loading;
      expect(ayat[0]?.translations).toEqual(['']);
      expect(ayat[0]?.arabic).toBeTruthy();
    });
  });

  it.each([
    'bustandeen_surah_extras_114_en.sahih+en.transliteration_v1',
    'bustandeen_surah_text_114_en.sahih+en.transliteration_v2',
  ])('takes only the translations from an old copy (%s) and deletes it', async (oldKey) => {
    store.set(
      oldKey,
      surahFile(114).ayahs.map((_, i) => ({
        translations: [`saved ${i + 1}`],
        transliteration: 'old damaged line',
      }))
    );
    serverAnswer = () => new Response(null, { status: 503 });
    const ayat = await loadSurahText(114, ['en.sahih'], true);
    expect(apiCalls).toEqual([]);
    expect(ayat[5]?.translations).toEqual(['saved 6']);
    expect(ayat[5]?.transliteration).toBe('');
    expect(store.has(oldKey)).toBe(false);
    expect(JSON.stringify([...store])).not.toContain('old damaged line');
  });

  it('caches the translations: the second open makes no API call', async () => {
    await loadSurahText(1, ['en.sahih']);
    await loadSurahText(1, ['en.sahih']);
    expect(apiCalls).toHaveLength(1);
  });

  it('mends the damaged words of the Bangla translations, also in a saved copy', async () => {
    // As tanzil.net and alquran.cloud still send them (2026-12-14)
    const saved = Array.from({ length: 200 }, () => ({ translations: ['ঠিক আছে', 'fine'] }));
    saved[96] = { translations: ['যে লোকের সামর্থ?2480;য়েছে এ পর্যন্ত পৌছার।', 'fine'] };
    saved[124] = { translations: ['তোমাদের পালনকর্তা চিহি\u07e6#2468; ঘোড়ার উপর', 'fine'] };
    const { idbSet } = await import('./idbCache.js');
    await idbSet('bustandeen_surah_extras_3_bn.bengali+en.sahih_v1', saved);
    const ayat = await loadSurahText(3, ['bn.bengali', 'en.sahih']);
    expect(apiCalls).toEqual([]);
    expect(ayat[96]?.translations).toEqual(['যে লোকের সামর্থ্য রয়েছে এ পর্যন্ত পৌছার।', 'fine']);
    expect(ayat[124]?.translations[0]).toBe('তোমাদের পালনকর্তা চিহ্নিত ঘোড়ার উপর');
    expect(ayat[0]?.translations).toEqual(['ঠিক আছে', 'fine']);
  });

  it('a repair leaves no stray code, and does nothing once the source is mended', () => {
    for (const [edition, fixes] of Object.entries(TRANSLATION_FIXES)) {
      for (const [key, [broken, whole]] of Object.entries(fixes)) {
        const [s = 0, a = 0] = key.split(':').map(Number);
        expect(whole).toMatch(/^[\u0980-\u09ff ?’।]+$/);
        expect(mendTranslation(edition, s, a, `ক ${broken} খ`)).toBe(`ক ${whole} খ`);
        expect(mendTranslation(edition, s, a, `ক ${whole} খ`)).toBe(`ক ${whole} খ`);
      }
    }
  });

  it('still shows the Arabic when the translations cannot be fetched', async () => {
    apiUp = false;
    const ayat = await loadSurahText(1, ['en.sahih']);
    expect(ayat.map((a) => a.arabic)).toEqual(surahFile(1).ayahs);
    expect(ayat[0]?.translations).toEqual(['']);
    expect(ayat[6]?.number).toBe(7);
    apiUp = true;
    await loadSurahText(1, ['en.sahih']); // not cached as empty: tries again
    expect(apiCalls).toHaveLength(2);
  });

  it('reuses translations cached before v5.78.0 but never their Arabic', async () => {
    const legacyKey = 'bustandeen_surah_text_114_en.sahih_v2';
    store.set(
      legacyKey,
      surahFile(114).ayahs.map((_, i) => ({
        numberInSurah: i + 1,
        number: 6231 + i,
        arabic: 'old api text',
        translations: [`cached ${i + 1}`],
      }))
    );
    const ayat = await loadSurahText(114, ['en.sahih']);
    expect(apiCalls).toEqual([]);
    expect(ayat[0]?.translations).toEqual(['cached 1']);
    expect(ayat.map((a) => a.arabic)).toEqual(arabicAyahs(surahFile(114)));
    expect(store.has(legacyKey)).toBe(false);
  });
});
