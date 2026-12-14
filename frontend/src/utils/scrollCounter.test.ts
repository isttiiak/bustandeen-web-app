import { describe, expect, it } from 'vitest';
import { ScrollCounter, secondsToRead, type SeenAyah } from './scrollCounter.js';

const LINE = 280;
const ayah = (i: number, bottom: number, words = 10): SeenAyah => ({ i, words, bottom });
const run = (c: ScrollCounter, sec: number, on: SeenAyah[], atEnd = false) => {
  const read: number[] = [];
  for (let s = 0; s < sec; s += 0.2) read.push(...c.tick(0.2, on, LINE, atEnd));
  return read;
};

describe('what counts as read while scrolling', () => {
  it('asks for longer on a long āyah, within limits; the Page view reads faster', () => {
    expect(secondsToRead(1, 'list')).toBe(0.8);
    expect(secondsToRead(20, 'list')).toBeCloseTo(3);
    expect(secondsToRead(20, 'page')).toBeCloseTo(2);
    expect(secondsToRead(200, 'list')).toBe(6);
  });

  it('does not count an āyah still below the reading line, however long it waits', () => {
    expect(run(new ScrollCounter('list'), 30, [ayah(0, 500)])).toEqual([]);
  });

  it('counts an āyah once its end passed the line and it was there long enough', () => {
    const c = new ScrollCounter('list');
    run(c, 2, [ayah(0, 400), ayah(1, 700)]);
    expect(run(c, 0.2, [ayah(0, 200), ayah(1, 500)])).toEqual([0]);
    expect(run(c, 5, [ayah(0, 200), ayah(1, 500)])).toEqual([]);
  });

  it('does not count āyāt flung past', () => {
    const c = new ScrollCounter('list');
    c.tick(0.2, [ayah(0, 100), ayah(1, 400)], LINE, false);
    expect(c.tick(0.2, [ayah(40, 400)], LINE, false)).toEqual([]);
  });

  it('counts one scrolled off the top after its time', () => {
    const c = new ScrollCounter('list');
    run(c, 2, [ayah(0, 400)]);
    expect(c.tick(0.2, [ayah(1, 400)], LINE, false)).toEqual([0]);
  });

  it('at the end, the āyāt left on screen count one after another', () => {
    const c = new ScrollCounter('list');
    const left = [ayah(0, 400), ayah(1, 500), ayah(2, 600)];
    expect(run(c, 2, left, true)).toEqual([]);
    expect(run(c, 1.4, left, true)).toEqual([0]);
    expect(run(c, 7, left, true)).toEqual([1, 2]);
  });

  it('going on to the next surah counts only what was on screen long enough', () => {
    const c = new ScrollCounter('page');
    run(c, 1.2, [ayah(0, 400), ayah(1, 500, 50)]);
    expect(c.settle()).toEqual([0]);
    expect(c.settle()).toEqual([]);
  });
});
