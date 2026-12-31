import { test, expect } from '@playwright/test';
import pickQuestions from '../src/components/pickQuestions.js';

const shuffle = (array) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const chapter = (name, size) =>
  Array.from({ length: size }, (_, i) => ({ id: `${name}-q${i}` }));

const countByChapter = (questions) =>
  questions.reduce((counts, { id }) => {
    const name = id.replace(/-q\d+$/, '');
    counts[name] = (counts[name] || 0) + 1;
    return counts;
  }, {});

test.describe('Quiz question selection', () => {
  test('gives chapters of different sizes an equal share', () => {
    const pool = [...chapter('a', 200), ...chapter('b', 10), ...chapter('c', 10), ...chapter('d', 10)];

    const picked = pickQuestions(pool, 20, new Set(), shuffle);

    expect(countByChapter(picked)).toEqual({ a: 5, b: 5, c: 5, d: 5 });
    expect(new Set(picked.map(q => q.id)).size).toBe(20);
  });

  test('hands the share of a small chapter to the others', () => {
    const pool = [...chapter('a', 2), ...chapter('b', 30), ...chapter('c', 30)];

    const picked = pickQuestions(pool, 20, new Set(), shuffle);

    expect(countByChapter(picked)).toEqual({ a: 2, b: 9, c: 9 });
  });

  test('takes one each from different chapters when there are more chapters than questions', () => {
    const pool = ['a', 'b', 'c', 'd', 'e'].flatMap(name => chapter(name, 4));

    const picked = pickQuestions(pool, 3, new Set(), shuffle);

    expect(Object.values(countByChapter(picked))).toEqual([1, 1, 1]);
  });

  test('shows every question of a chapter before repeating one', () => {
    const pool = [...chapter('a', 6), ...chapter('b', 40)];
    const seenIds = new Set();
    const fromA = () => pickQuestions(pool, 4, seenIds, shuffle)
      .map(q => q.id)
      .filter(id => id.startsWith('a-'));

    const shown = [...fromA(), ...fromA(), ...fromA()];

    expect(new Set(shown).size).toBe(6);
  });

  test('treats questions without a chapter as one group', () => {
    const pool = [...chapter('a', 10), ...Array.from({ length: 10 }, (_, i) => ({ id: `user_${i}` }))];

    const picked = pickQuestions(pool, 6, new Set(), shuffle);

    expect(picked.filter(q => q.id.startsWith('user_'))).toHaveLength(3);
  });
});
