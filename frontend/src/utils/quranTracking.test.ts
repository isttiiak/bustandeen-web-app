import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { khatamAfter } from './ayahRanges.js';
import { ListenMeter } from './listenMeter.js';
import { SURAH_AYAH_COUNTS, surahStartIndex } from './surahAyahCounts.js';
import { SurahReading } from './surahReading.js';
import { QuranSessionRecorder, stillnessAllowedMs } from './quranSession.js';

describe('which āyāt are new reading', () => {
  /** Walks the reader like the Next and Previous buttons do, from āyah index `at`. */
  const walk = (reading: SurahReading, at: number, moves: string) => {
    const counted: number[] = [];
    for (const m of moves) {
      if (m === '<') at--;
      else {
        if (reading.pass(at)) counted.push(at);
        at++;
      }
    }
    return counted;
  };
  const from = (at: number) => {
    const r = new SurahReading();
    r.restart(at);
    return r;
  };

  it('stepping back for the meaning and forward again counts nothing twice or anew', () => {
    // The owner's report (2026-12-14): goal 3, one āyah read, back three, forward.
    expect(walk(from(99), 99, '>')).toEqual([99]);
    expect(walk(from(99), 99, '><<<>>>')).toEqual([99]);
    expect(walk(from(99), 99, '><<<>>>>>')).toEqual([99, 100, 101]);
    expect(walk(from(99), 99, '<<>>')).toEqual([]);
  });

  it('the same surah read three times a day counts three times', () => {
    const r = new SurahReading();
    let total = 0;
    for (let i = 0; i < 3; i++) {
      r.restart(); // opened again, or "Start over"
      total += walk(r, 0, '>>>>').length;
    }
    expect(total).toBe(12);
  });

  it('"Continue" goes on with the same reading, also after stepping back', () => {
    const first = from(0);
    walk(first, 0, '>>>>>>>>>><<<'); // ten read, left at the eighth
    expect(first.reach()).toEqual([1, 11]);
    const later = new SurahReading();
    later.resume(7, first.reach());
    expect(walk(later, 7, '>>>>>')).toEqual([10, 11]);
    // Left again before anything new: still the same reading
    const again = new SurahReading();
    again.resume(5, later.reach());
    expect(walk(again, 5, '<<>>>>>>>>>>')).toEqual([12]);
  });

  it('a place saved before this was kept goes on from the place itself', () => {
    const r = new SurahReading();
    r.resume(7, undefined);
    expect(walk(r, 7, '<<>>>')).toEqual([7]);
    r.resume(7, [1, 3]); // does not fit the place: ignored
    expect(walk(r, 7, '>')).toEqual([7]);
  });

  it('the jump menu: back is stepping back, the first āyah starts again, ahead is new', () => {
    const r = from(0);
    walk(r, 0, '>>>>>'); // 0-4
    expect(r.jump(2)).toBe(false);
    expect(walk(r, 2, '>>>>')).toEqual([5]);
    expect(r.jump(50)).toBe(true); // skipped some
    expect(walk(r, 50, '>>')).toEqual([50, 51]);
    expect(r.reach()).toEqual([51, 53]);
    r.jump(4); // back to where it was left: 4 and 5 were read, 6 was not
    expect(walk(r, 4, '>>>')).toEqual([6]);
    r.jump(0);
    expect(walk(r, 0, '>>>')).toEqual([0, 1, 2]);
  });

  it('the bookmark crosses āyāt in order only', () => {
    expect(khatamAfter(10, [12, 10, 11])).toBe(13);
    expect(khatamAfter(10, [8, 9])).toBe(10);
    expect(khatamAfter(10, [12])).toBe(10);
  });
});

describe('the surah table', () => {
  it('matches the bundled Quran text', () => {
    for (let s = 1; s <= 114; s++) {
      const file = `public/quran/uthmani/${s}.json`;
      expect(existsSync(file)).toBe(true);
      const { start } = JSON.parse(readFileSync(file, 'utf8')) as { start: number };
      expect(surahStartIndex(s)).toBe(start - 1);
    }
    expect(surahStartIndex(114) + SURAH_AYAH_COUNTS[114]!).toBe(6236);
  });
});

describe('listening time', () => {
  const T = 1_800_000_000_000;

  it('counts the minutes a locked phone played, not the ticks it missed', () => {
    const m = new ListenMeter();
    m.markAt(0, T);
    let sec = m.advance(669, T + 669_000).sec; // 11:09, then the screen goes off
    sec += m.advance(1255, T + 1_255_000).sec; // 20:55, the surah ends
    expect(Math.round(sec)).toBe(1255);
    expect(m.ayatHeard(1255, 118)).toHaveLength(118);
  });

  it('says when the last second was heard, even if the phone woke up much later', () => {
    const m = new ListenMeter();
    m.markAt(0, T);
    const r = m.advance(600, T + 4 * 3_600_000);
    expect(r).toEqual({ sec: 600, until: T + 600_000 });
  });

  it('at another speed counts the minutes spent, and every āyah heard', () => {
    for (const speed of [0.5, 0.75, 1.25, 1.5]) {
      const m = new ListenMeter();
      m.markAt(0, T);
      const spent = 1200 / speed; // the whole surah with the screen off
      const { sec } = m.advance(1200, T + spent * 1000, false, speed);
      expect(sec).toBeCloseTo(spent);
      expect(m.ayatHeard(1200, 118)).toHaveLength(118);
    }
  });

  it('a seek, a pause or a stall is not listening', () => {
    const m = new ListenMeter();
    m.markAt(0, T);
    m.advance(10, T + 10_000);
    m.markAt(500, T + 10_500); // dragged the bar
    expect(m.advance(501, T + 11_500).sec).toBe(1);
    expect(m.advance(501, T + 60_000).sec).toBe(0); // stalled
    m.markAt(501, T + 900_000); // paused for long, then play
    expect(m.advance(502, T + 901_000).sec).toBe(1);
    // A jump nobody announced is worth no more than the time that passed
    expect(m.advance(900, T + 902_000).sec).toBe(3);
  });

  it('moving on from a surah that ended adds nothing', () => {
    const m = new ListenMeter();
    m.markAt(0, T);
    m.advance(11.4, T + 11_400);
    m.reset(); // it ended; the audio's position is still 11.4
    expect(m.advance(11.4, T + 60_000).sec).toBe(0);
    expect(m.heardSec()).toBe(0);
  });

  it('"Continue" finishes the āyah it stopped in, and counts none of those before', () => {
    const m = new ListenMeter();
    // 100 s, ten āyāt of 10 s; stopped at 0:34, in the fourth
    expect(m.continueFrom(34, 100, 10)).toEqual([1, 2, 3]);
    // Stopped a breath before the end of the fourth, which was counted then
    expect(new ListenMeter().continueFrom(39.5, 100, 10)).toEqual([1, 2, 3, 4]);
    m.markAt(34, T);
    m.advance(51, T + 17_000);
    expect(m.ayatHeard(100, 10)).toEqual([4, 5]);
  });

  it('back at the start, what plays next is a new listening', () => {
    const m = new ListenMeter();
    m.markAt(0, T);
    m.advance(50, T + 50_000);
    m.markAt(0, T + 50_000);
    expect(m.advance(0, T + 51_000, true).sec).toBe(0); // only dragged there
    expect(m.ayatHeard(100, 10)).toHaveLength(5);
    m.advance(20, T + 71_000, true);
    expect(m.ayatHeard(100, 10)).toEqual([1, 2]);
  });

  it('hearing a passage again adds time but no new āyāt', () => {
    const m = new ListenMeter();
    m.markAt(0, T);
    m.advance(50, T + 50_000);
    expect(m.ayatHeard(100, 10)).toEqual([1, 2, 3, 4, 5]);
    m.markAt(20, T + 50_000);
    expect(m.advance(50, T + 80_000).sec).toBe(30);
    expect(m.ayatHeard(100, 10)).toEqual([1, 2, 3, 4, 5]);
    expect(m.heardSec()).toBe(50);
  });

  it('starting in the middle counts only whole āyāt heard', () => {
    const m = new ListenMeter();
    m.markAt(25, T);
    m.advance(50, T + 25_000);
    expect(m.ayatHeard(100, 10)).toEqual([4, 5]);
  });
});

describe('a session', () => {
  const T = Date.parse('2026-12-14T10:00:00.000Z');
  let n = 0;
  const recorder = (source: 'read' | 'listen' = 'read') =>
    new QuranSessionRecorder(source, '2026-12-14', () => `session-${++n}`);

  it('tells 12 minutes of tafsir from 3 minutes of reading', () => {
    const r = recorder();
    r.mode = 'khatam';
    for (let s = 1; s <= 180; s++) {
      r.addTime({ surah: 2, ayah: 254, sec: 1, until: T + s * 1000 });
    }
    r.addAyat(2, [254]);
    for (let s = 181; s <= 900; s++) {
      r.addTime({ surah: 2, ayah: 255, sec: 1, until: T + s * 1000, tafsirEdition: 169 });
    }
    expect(r.body()).toMatchObject({
      startedAt: '2026-12-14T10:00:00.000Z',
      endedAt: '2026-12-14T10:15:00.000Z',
      activeDurationSec: 900,
      tafsirSec: 720,
      ayahCount: 1,
      mode: 'khatam',
      parts: [{ surah: 2, sec: 900, ayat: 1, from: 254, to: 254 }],
      tafsir: [{ surah: 2, ayah: 255, edition: 169, sec: 720 }],
    });
  });

  it('keeps the time spent writing a note apart from the reading', () => {
    const r = recorder();
    r.addTime({ surah: 2, ayah: 286, sec: 60, until: T + 60_000 });
    r.addTime({ surah: 2, ayah: 286, sec: 120, until: T + 180_000, note: true });
    r.addTime({ surah: 3, ayah: 8, sec: 3, until: T + 183_000, note: true }); // a glance
    expect(r.body()).toMatchObject({
      activeDurationSec: 183,
      tafsirSec: 0,
      notesSec: 123,
      notes: [{ surah: 2, ayah: 286, sec: 120 }],
    });
    expect(stillnessAllowedMs({ writing: true })).toBe(180_000);
  });

  it('keeps each surah heard apart inside one session', () => {
    const r = recorder('listen');
    r.addTime({ surah: 18, sec: 900, until: T + 900_000 });
    r.addAyat(18, [1, 2, 3]);
    r.addTime({ surah: 36, sec: 1200, until: T + 2_100_000 });
    r.addTime({ surah: 67, sec: 600, until: T + 2_700_000 });
    const b = r.body()!;
    expect(b.activeDurationSec).toBe(2700); // 15 + 20 + 10 minutes
    expect(b.parts.map((p) => [p.surah, p.sec])).toEqual([
      [18, 900],
      [36, 1200],
      [67, 600],
    ]);
    expect(Date.parse(b.endedAt) - Date.parse(b.startedAt)).toBe(2_700_000);
  });

  it('a long break or a new day starts a new session and hands over the old one', () => {
    const r = recorder();
    const first = r.sessionId;
    r.addTime({ surah: 1, ayah: 1, sec: 60, until: T + 60_000 });
    expect(r.rollover(T + 5 * 60_000, '2026-12-14')).toEqual({ rolled: false, finished: null });
    const broke = r.rollover(T + 60 * 60_000, '2026-12-14');
    expect(broke.finished).toMatchObject({ clientSessionId: first, activeDurationSec: 60 });
    expect(r.sessionId).not.toBe(first);
    expect(r.body()).toBeNull();
    expect(r.rollover(T + 61 * 60_000, '2026-12-15')).toEqual({ rolled: true, finished: null });
    expect(r.sessionDay).toBe('2026-12-15');
  });

  it('a glance at the page or the tafsir is not kept', () => {
    const r = recorder();
    r.addTime({ surah: 1, ayah: 1, sec: 4, until: T });
    expect(r.body()).toBeNull();
    r.addTime({ surah: 1, ayah: 1, sec: 3, until: T + 3000, tafsirEdition: 169 });
    expect(r.body()).toMatchObject({ tafsirSec: 3, tafsir: [] });
  });

  it('an open page is taken as left after a time that fits what is on it', () => {
    expect(stillnessAllowedMs({ words: 4 })).toBe(60_000);
    expect(stillnessAllowedMs({ words: 50 })).toBe(180_000);
    expect(stillnessAllowedMs({ words: 128 })).toBe(300_000);
    expect(stillnessAllowedMs({ tafsirChars: 200 })).toBe(120_000);
    expect(stillnessAllowedMs({ tafsirChars: 12_000 })).toBe(420_000);
  });
});
